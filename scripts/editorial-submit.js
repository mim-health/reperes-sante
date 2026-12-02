#!/usr/bin/env node
'use strict';
// Single entrypoint for already medically approved editorial snapshots.
const fs=require('fs'),cp=require('child_process'),path=require('path');
const p=require('./editorial-publish');
const root=path.resolve(__dirname,'..');
function main(){
 const [bundleFile,approvalFile]=process.argv.slice(2);
 if(!bundleFile||!approvalFile)throw Error('Usage: node scripts/editorial-submit.js BUNDLE.json APPROVAL.json');
 const bundle=JSON.parse(fs.readFileSync(bundleFile,'utf8'));
 const approval=JSON.parse(fs.readFileSync(approvalFile,'utf8'));
 // The original engine validates the approval, snapshot hash, conflicts and duplicates,
 // then commits the approved sources together. Never synthesize medical approval.
 cp.execFileSync(process.execPath,[path.join(__dirname,'editorial-publish.js'),'publish',path.resolve(bundleFile),path.resolve(approvalFile),'--commit','--push'],{cwd:root,stdio:'inherit'});
 const sha=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 console.log(JSON.stringify({requestId:bundle.requestId,commit:sha,state:'COMMITTED_PUBLICATION_PENDING',workflow:'mag-editorial-publish.yml'}));
}
if(require.main===module){try{main()}catch(e){console.error(e.message);process.exitCode=1;}}
