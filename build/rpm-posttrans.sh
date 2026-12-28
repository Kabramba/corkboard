#!/bin/sh
# On an update rpm runs the old package's clean-up after the new files are in place, and that takes the corkboard command away: put it back.
if type update-alternatives >/dev/null 2>&1; then
  update-alternatives --install /usr/bin/corkboard corkboard /opt/Corkboard/corkboard 100
else
  ln -sf /opt/Corkboard/corkboard /usr/bin/corkboard
fi
