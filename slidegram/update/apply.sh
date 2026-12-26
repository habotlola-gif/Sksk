#!/bin/bash
# Исходники Slidegram на Telegram 13.4.6. Нужны git 2.43 или новее и около 3 ГБ места.
#   ./apply.sh ПАПКА
# exteraGram 13.2.2 со slidegram.patch сливается с Telegram 13.4.6 самим git, затем telegram.patch
# приводит результат к нашему: в нём места, которые git не может слить сам, и всё новое.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
to=${1:?куда: ./apply.sh ПАПКА}
EXTERA=${EXTERA:-https://github.com/exteraSquad/exteraGram}
TELEGRAM=${TELEGRAM:-https://github.com/DrKLO/Telegram}
EXTERA_COMMIT=b4d852f48f2734a0bee1a74a0939be621612262a
OLD=21f7d109da6ab3506c9e9577f98c6a38771ab335
NEW=4a0740dc2a41e53bbb563eee9dafdcf3999bb8d7

git init -q "$to"; cd "$to"
export GIT_AUTHOR_NAME=slidegram GIT_AUTHOR_EMAIL=slidegram@localhost GIT_COMMITTER_NAME=slidegram GIT_COMMITTER_EMAIL=slidegram@localhost
git fetch -q --depth 1 "$EXTERA" "$EXTERA_COMMIT"
git fetch -q --depth 60 "$TELEGRAM" "$NEW"
git checkout -q --detach "$EXTERA_COMMIT"
git apply --index --whitespace=nowarn "$here/../slidegram.patch"
ours=$(git commit-tree "$(git write-tree)" -p "$OLD" -m "Slidegram 13.2.2")
merged=$(git -c merge.renameLimit=20000 -c merge.conflictStyle=merge merge-tree --write-tree -X ours "$ours" "$NEW" 2>/dev/null | head -1) || true
git reset -q --hard "$NEW"
git read-tree --reset -u "$merged"
git rm -q --cached -r --pathspec-from-file="$here/removed.txt"
xargs -d '\n' rm -rf < "$here/removed.txt"
git apply --index --whitespace=nowarn "$here/telegram.patch"
echo "Готово: $(git write-tree)"
echo "Дальше: git submodule update --init --recursive --depth 1, свои API_KEYS и ключ подписи, затем"
echo "./gradlew :TMessagesProj:assembleLiteArm64Release -x :TMessagesProj:uploadCrashlyticsMappingFileLiteArm64Release"
