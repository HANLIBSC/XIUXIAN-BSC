// Rebuild from skalenetwork/mldsa-solidity@088fee22dcacfc788fbf79bcc1b62daf4f26a5cf.
// Run from tide. Pass a build directory containing mldsa and node_modules.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const dir=resolve(process.argv[2]),solc=createRequire(dir+'/package.json')('solc')
const revision='088fee22dcacfc788fbf79bcc1b62daf4f26a5cf'
if(!solc.version().startsWith('0.8.37+')||execFileSync('git',['rev-parse','HEAD'],{cwd:dir+'/mldsa'}).toString().trim()!==revision)throw Error('compiler or source changed')
const sources={},read=f=>readFileSync(dir+'/'+f,'utf8')
for(const name of ['MLDSA.sol','IMLDSAVerifier.sol'])sources[name]={content:read('mldsa/src/'+name)}
const inc='@openzeppelin/contracts/utils/introspection/IERC165.sol'
sources[inc]={content:read('node_modules/'+inc)}
sources['Read.sol']={content:`// SPDX-License-Identifier: MIT
pragma solidity 0.8.37;
import {MLDSA} from "./MLDSA.sol";
import {ML_DSA_65} from "./IMLDSAVerifier.sol";
contract Read {
 constructor(bytes memory key, bytes memory message, bytes memory signature) {
    require(block.chainid == 56 && message.length == 32);
    bool accepted = MLDSA.verify(ML_DSA_65, key, message, signature);
    // Return the word as the simulation result. Never send as a transaction.
    assembly ("memory-safe") { mstore(0, accepted) return(0, 32) }
 }
}`}
const out=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{viaIR:true,evmVersion:'cancun',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['evm.bytecode.object']}}}})))
if(out.errors?.some(e=>e.severity==='error'))throw Error(JSON.stringify(out.errors))
const code=out.contracts['Read.sol'].Read.evm.bytecode.object
console.log('read-only init code bytes',code.length/2)
writeFileSync('src/mainnetCode.js','/*! '+read('mldsa/LICENSE')+'\n'+read('OZ-LICENSE')+' */\nexport const init65="'+code+'"\n')
