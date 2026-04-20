"""
Export the trained MobileNetV2 binary classifier to ExecuTorch .pte format.

Requirements:
    pip install torch torchvision executorch

    Follow ExecuTorch install guide for your platform:
    https://pytorch.org/executorch/stable/getting-started-setup.html

Usage:
    python scripts/export_model.py

Input:
    hotdog_mobilenetv2.pth  (produced by train_model.py)

Output:
    assets/models/hotdog_model.pte  (~2-3 MB)

Integration:
    Once the .pte file exists, update src/hooks/use-classifier.ts to use
    ClassificationModule.fromCustomModel() with a custom label map
    { HOTDOG: 0, NOT_HOTDOG: 1 } instead of the built-in EfficientNet model.
"""

import os
import torch
import torch.nn as nn
from torchvision import models

WEIGHTS_PATH = "hotdog_mobilenetv2.pth"
OUTPUT_PATH = os.path.join("assets", "models", "hotdog_model.pte")


def build_model():
    model = models.mobilenet_v2(weights=None)
    model.classifier = nn.Sequential(
        nn.Dropout(0.2),
        nn.Linear(1280, 2),  # 2 classes: hot dog (0), not hot dog (1)
    )
    return model


def main():
    if not os.path.exists(WEIGHTS_PATH):
        print(f"ERROR: {WEIGHTS_PATH} not found. Run train_model.py first.")
        return

    print(f"Loading weights from {WEIGHTS_PATH}…")
    model = build_model()
    # Load binary classifier weights; remap single-output to dual-output
    state = torch.load(WEIGHTS_PATH, map_location="cpu")
    # The trained model has a 1-output head; convert to 2-output for ExecuTorch classification contract
    w = state["classifier.1.weight"]  # shape [1, 1280]
    b = state["classifier.1.bias"]    # shape [1]
    new_state = dict(state)
    new_state["classifier.1.weight"] = torch.cat([w, -w], dim=0)  # [2, 1280]
    new_state["classifier.1.bias"] = torch.cat([b, -b], dim=0)    # [2]
    model.load_state_dict(new_state)
    model.eval()

    dummy = torch.randn(1, 3, 224, 224)

    print("Tracing model…")
    traced = torch.jit.trace(model, dummy)

    print("Exporting to ExecuTorch .pte…")
    try:
        from executorch.exir import to_edge
        from torch.export import export
        from executorch.backends.xnnpack.partition.xnnpack_partitioner import XnnpackPartitioner

        exported = export(model, (dummy,))
        edge = to_edge(exported)
        edge = edge.to_backend(XnnpackPartitioner())
        exec_prog = edge.to_executorch()

        os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
        with open(OUTPUT_PATH, "wb") as f:
            exec_prog.write_to_file(f)

        size_mb = os.path.getsize(OUTPUT_PATH) / (1024 * 1024)
        print(f"✓ Exported to {OUTPUT_PATH} ({size_mb:.1f} MB)")

    except ImportError:
        # Fallback: save TorchScript for manual conversion
        fallback_path = "hotdog_mobilenetv2_traced.pt"
        torch.jit.save(traced, fallback_path)
        print(f"executorch not installed — saved TorchScript to {fallback_path}")
        print("Install ExecuTorch and re-run, or convert the .pt manually.")

    print("\nNext step:")
    print("  Update src/hooks/use-classifier.ts to use the custom .pte model")
    print("  via ClassificationModule.fromCustomModel() with label map:")
    print("    { HOTDOG: 0, NOT_HOTDOG: 1 }")


if __name__ == "__main__":
    main()
