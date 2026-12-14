"""Master diagram generator for all 48 HSV EIU Capstone 1 Report figures (D01-D48)."""
from __future__ import annotations

import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from diagrams_part1 import build_all_part1
from diagrams_part2 import build_all_part2
from diagrams_part3 import build_all_part3


def main() -> None:
    out_dir = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "diagrams"))
    os.makedirs(out_dir, exist_ok=True)
    names = []
    names.extend(build_all_part1(out_dir))
    names.extend(build_all_part2(out_dir))
    names.extend(build_all_part3(out_dir))
    print(f"Generated {len(names)} diagrams in {out_dir}: {names[0]}..{names[-1]}")


if __name__ == "__main__":
    main()
