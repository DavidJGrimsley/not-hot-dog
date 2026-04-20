"""
Train a binary hot dog / not hot dog classifier using MobileNetV2 transfer learning.

Requirements:
    pip install torch torchvision datasets pillow

Usage:
    python scripts/train_model.py

Output:
    hotdog_mobilenetv2.pth  (in project root)
"""

import os
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, random_split
from torchvision import models, transforms
from datasets import load_dataset

EPOCHS = 10
BATCH_SIZE = 32
LR = 1e-4
OUTPUT_PATH = "hotdog_mobilenetv2.pth"

MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]

train_transform = transforms.Compose([
    transforms.Resize(256),
    transforms.RandomCrop(224),
    transforms.RandomHorizontalFlip(),
    transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),
    transforms.ToTensor(),
    transforms.Normalize(MEAN, STD),
])

val_transform = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize(MEAN, STD),
])


class HotdogDataset(torch.utils.data.Dataset):
    def __init__(self, hf_split, transform):
        self.data = hf_split
        self.transform = transform

    def __len__(self):
        return len(self.data)

    def __getitem__(self, idx):
        item = self.data[idx]
        image = item["image"].convert("RGB")
        label = float(item["label"])  # 1 = hot dog, 0 = not hot dog
        return self.transform(image), torch.tensor(label)


def build_model():
    model = models.mobilenet_v2(weights=models.MobileNet_V2_Weights.IMAGENET1K_V1)
    for param in model.parameters():
        param.requires_grad = False
    # Replace classifier head: 1280 → 1 (binary logit)
    model.classifier = nn.Sequential(
        nn.Dropout(0.2),
        nn.Linear(1280, 1),
    )
    return model


def main():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}")

    print("Loading dataset from HuggingFace (truepositive/hotdog_nothotdog)…")
    ds = load_dataset("truepositive/hotdog_nothotdog")

    full_train = HotdogDataset(ds["train"], train_transform)
    val_dataset = HotdogDataset(ds["test"], val_transform)

    val_size = int(0.2 * len(full_train))
    train_size = len(full_train) - val_size
    train_dataset, _ = random_split(full_train, [train_size, val_size])

    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True, num_workers=2)
    val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE, shuffle=False, num_workers=2)

    model = build_model().to(device)
    criterion = nn.BCEWithLogitsLoss()
    optimizer = torch.optim.Adam(model.classifier.parameters(), lr=LR)
    scheduler = torch.optim.lr_scheduler.StepLR(optimizer, step_size=5, gamma=0.1)

    best_val_acc = 0.0
    for epoch in range(EPOCHS):
        model.train()
        running_loss = 0.0
        for images, labels in train_loader:
            images, labels = images.to(device), labels.to(device).unsqueeze(1)
            optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()
            running_loss += loss.item()

        # Validation
        model.eval()
        correct = total = 0
        with torch.no_grad():
            for images, labels in val_loader:
                images, labels = images.to(device), labels.to(device)
                outputs = model(images).squeeze(1)
                preds = (torch.sigmoid(outputs) > 0.5).float()
                correct += (preds == labels).sum().item()
                total += labels.size(0)

        val_acc = correct / total
        print(f"Epoch {epoch+1}/{EPOCHS} — loss: {running_loss/len(train_loader):.4f}  val_acc: {val_acc:.4f}")
        scheduler.step()

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            torch.save(model.state_dict(), OUTPUT_PATH)
            print(f"  ✓ Saved best model (val_acc={val_acc:.4f})")

    print(f"\nTraining complete. Best val accuracy: {best_val_acc:.4f}")
    print(f"Model saved to: {OUTPUT_PATH}")
    print("Next step: run  python scripts/export_model.py")


if __name__ == "__main__":
    main()
