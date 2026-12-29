// VERGLAS. Copyright (C) 2026 Kestrafell. SPDX-License-Identifier: GPL-3.0-or-later. Voir LISEZMOI.txt
const fs=require('fs');fs.writeFileSync(__dirname+'/index.html',fs.readFileSync(__dirname+'/shell.html','utf8').replace('/*SIM*/',()=>fs.readFileSync(__dirname+'/sim.js','utf8')));
