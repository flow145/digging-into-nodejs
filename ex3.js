#!/usr/bin/env node

import { createReadStream, createWriteStream } from 'node:fs'
import { resolve as _resolve, join } from 'node:path'
import { Transform } from 'node:stream'
import { createGunzip, createGzip } from 'node:zlib'
import { CAF } from 'caf'
import minimist from 'minimist'

const args = minimist(process.argv.slice(2), {
	boolean: ['help', 'in', 'out', 'compress', 'uncompress'],
	string: ['file'],
})

const processFileWithCaf = CAF(processFile)

const streamComplete = (stream) =>
	new Promise((resolve, reject) => {
		stream.on('end', resolve)
		stream.on('error', reject)
	})

const BASE_PATH = _resolve(process.env.BASE_PATH || import.meta.dirname)
const TIMEOUT = 1000

let outFile = join(BASE_PATH, 'out.txt')

if (args.help) printHelp()
else if (args.in || args._.includes('-')) {
	const tooLong = CAF.timeout(TIMEOUT, 'Took too long!')
	processFileWithCaf(tooLong, process.stdin).catch(printError)
} else if (args.file) {
	const stream = createReadStream(join(BASE_PATH, args.file))
	const tooLong = CAF.timeout(TIMEOUT, 'Took too long!')

	processFileWithCaf(tooLong, stream)
		.then(() => {
			console.log('Done!')
		})
		.catch(printError)
} else printError('Incorrect usage', true)

function* processFile(signal, inStream) {
	let outStream = inStream

	if (args.uncompress) {
		const gunzipStream = createGunzip()
		outStream = outStream.pipe(gunzipStream)
	}

	const upperStream = new Transform({
		transform(chunk, _encoding, cb) {
			cb(null, chunk.toString().toUpperCase())
		},
	})

	outStream = outStream.pipe(upperStream)

	if (args.compress) {
		const gzip = createGzip()
		outStream = outStream.pipe(gzip)
		outFile = `${outFile}.gz`
	}

	const targetStream = args.out ? process.stdout : createWriteStream(outFile)

	outStream.pipe(targetStream)

	signal.pr.catch(() => {
		outStream.unpipe(targetStream)
		outStream.destroy()
	})

	yield streamComplete(outStream)
}

function printError(msg, includeHelp = false) {
	console.error(msg)
	if (includeHelp) {
		console.log('')
		printHelp()
	}
}

function printHelp() {
	console.log('Usage: ./ex3.js --file={FILENAME}')
	console.log('Options:')
	console.log('  --file={FILENAME}  Process the file.')
	console.log('  --in, -            Process STDIN.')
	console.log('  --out              Print to STDOUT.')
	console.log('  --compress         Compress output with gzip.')
	console.log('  --uncompress       Uncompress input with gzip.')
	console.log('  --help             Display this usage information.')
}
