#!/bin/sh
set -eu
export OUT="${OUT:-accept}"
AUDIT=1 node dev/stable/check.cjs ascend:129:8 cloud:130:10 canopy:112:12 cloudrun:309:9 storm:76:4 roof:152:5 swing:118:4 horiz:174:6 boost:30:2 fly:128:6 idle:36:8 run:252:5 spin:162:8 orbit:162:7 look:162:8 rise:140:5 ceiling:420:12 steep:118:6 ultra:150:10 plant:72:8 side:65:6 boost_30:53:8:12:1 boost_33:44:8:14:1 ascend_1:129:12:30:1 orbit_6:160:10:30:1 run_5:110:8:12:1
node dev/stable/accept.cjs
