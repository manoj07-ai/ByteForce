from configs.settings import DIRECTORIES, RAW, ROOT
from scripts.verify_environment import check_directories, main


def test_paths_are_local_and_distinct():
    assert RAW == ROOT / "data" / "raw"
    assert len(set(DIRECTORIES)) == len(DIRECTORIES)
    assert all(path.is_absolute() and path.is_relative_to(ROOT) for path in DIRECTORIES)


def test_missing_directory_reported_without_creation(tmp_path):
    missing = tmp_path / "missing"
    assert check_directories([tmp_path, missing]) == [f"Missing directory: {missing}"]
    assert not missing.exists()


def test_environment(monkeypatch, tmp_path):
    monkeypatch.chdir(tmp_path)
    assert main() == 0


def test_missing_dependency(monkeypatch):
    from scripts import verify_environment

    def unavailable(name):
        raise verify_environment.PackageNotFoundError(name)

    monkeypatch.setattr(verify_environment, "version", unavailable)
    assert main() == 1
