// Local by default. Only --mainnet transmits the public proof to BSC.
import {readFileSync} from 'node:fs'
import {checkReceipt,verify65} from '../../src/seal65.js'
if(!process.argv[2])throw Error('Usage: node dev/receipt/verify.mjs receipt.json [--mainnet]')
const proof=JSON.parse(readFileSync(process.argv[2],'utf8'))
if(!await checkReceipt(proof))throw Error('Invalid ML-DSA-65 receipt')
console.log('Local signature valid. The RPC metadata is informational and not signed.')
console.log('Mode:',proof.payload[1],'chain:',proof.payload[2],'event:',proof.payload[8],'digest:',proof.message)
if(process.argv.includes('--mainnet'))console.log('Fresh BSC verification:',await verify65(56,proof))
