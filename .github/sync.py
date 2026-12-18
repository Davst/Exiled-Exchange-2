import json
import re
import subprocess
import sys
from pathlib import Path


def git(*args):
    return subprocess.check_output(["git", *args], encoding="utf8").strip()


def version(tag):
    return tuple(map(int, tag.removeprefix("v").split(".")))


def prepare(tag):
    if not re.fullmatch(r"v\d+\.\d+\.\d+", tag):
        sys.exit("Unexpected upstream version")

    package = Path("main/package.json")
    current = json.loads(package.read_text())["version"]
    if version(tag) < version(current):
        sys.exit("Refusing to downgrade the application")
    if git("merge-base", "HEAD", tag) != git("rev-parse", tag + "^{commit}"):
        if version(tag) == version(current):
            sys.exit("Upstream changed an existing version; review the tag")
        result = subprocess.run(["git", "merge", "--no-commit", "--no-ff", tag])
        if result.returncode not in (0, 1) or not Path(".git/MERGE_HEAD").exists():
            sys.exit("Could not start the merge")
        git("restore", "--source=HEAD", "--staged", "--worktree", ".github")
        if git("ls-files", "-u"):
            sys.exit("Upstream conflicts require manual review")

    metadata = json.loads(package.read_text())
    lock = json.loads(Path("main/package-lock.json").read_text())
    if not all(v == tag[1:] for v in (
        metadata["version"], lock["version"], lock["packages"][""]["version"]
    )):
        sys.exit("Upstream tag and package versions disagree")
    if metadata["repository"]["url"] != "https://github.com/Davst/Exiled-Exchange-2.git":
        sys.exit("Review the package repository before releasing")
    if "repo: Exiled-Exchange-2" not in Path("main/electron-builder.yml").read_text():
        sys.exit("Review the updater configuration before releasing")
    if Path(".git/MERGE_HEAD").exists():
        git("commit", "-m", f"Merge Kvan7/Exiled-Exchange-2 {tag}")


if __name__ == "__main__":
    prepare(sys.argv[1])
