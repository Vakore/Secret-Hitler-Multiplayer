#!/bin/bash
export NODE_PATH=$(npm root -g)
for m in mouse keyboard gamepad touch-portrait touch-landscape; do timeout 330 node shots.js $m >> ../shots.log 2>&1; done
echo ALLDONE >> ../shots.log
