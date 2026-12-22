"""Run from the repository root with python -m scripts.verify_environment."""

import logging
import sys
from importlib.metadata import PackageNotFoundError, version

from configs.settings import DIRECTORIES, ROOT, configure_logging


def check_directories(paths):
    return [f"Missing directory: {path}" for path in paths if not path.is_dir()]


def main() -> int:
    configure_logging()
    errors = check_directories(DIRECTORIES)
    logging.info("Python %s", sys.version.split()[0])
    if sys.version_info[:2] != (3, 11):
        errors.append("Python 3.11 required")
    try:
        from packaging.requirements import Requirement
    except ImportError:
        errors.append("Install requirements.txt to enable package checks")
    else:
        for line in (ROOT / "requirements.txt").read_text().splitlines():
            if not line.strip() or line.startswith("#"):
                continue
            req = Requirement(line)
            try:
                installed = version(req.name)
            except PackageNotFoundError:
                errors.append(f"Missing package: {req.name}")
                continue
            logging.info("%s %s", req.name, installed)
            if installed not in req.specifier:
                errors.append(f"Expected {req}, found {installed}")
    for error in errors:
        logging.error(error)
    if not errors:
        logging.info("Requirements and all %d directories verified", len(DIRECTORIES))
    return int(bool(errors))


if __name__ == "__main__":
    sys.exit(main())
