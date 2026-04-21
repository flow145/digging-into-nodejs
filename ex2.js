#!/usr/bin/env node

import { createReadStream, createWriteStream } from 'node:fs'
import { join, resolve } from 'node:path'
import { Transform } from 'node:stream'
import { createGunzip, createGzip } from 'node:zlib'
import minimist from 'minimist'

const args = minimist(process.argv.slice(2), {
	boolean: ['help', 'in', 'out', 'compress', 'uncompress'],
	string: ['file'],
})

const BASE_PATH = resolve(process.env.BASE_PATH || import.meta.dirname)

let outFile = join(BASE_PATH, 'out.txt')

if (args.help) printHelp()
else if (args.in || args._.includes('-')) processFile(process.stdin)
else if (args.file) {
	const stream = createReadStream(join(BASE_PATH, args.file))
	processFile(stream)
} else printError('Incorrect usage', true)

function processFile(inStream) {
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
}

function printError(msg, includeHelp = false) {
	console.error(msg)
	if (includeHelp) {
		console.log('')
		printHelp()
	}
}

function printHelp() {
	console.log('Usage: ./ex2.js --file={FILENAME}')
	console.log('Options:')
	console.log('  --file={FILENAME}  Process the file.')
	console.log('  --in, -            Process STDIN.')
	console.log('  --out              Print to STDOUT.')
	console.log('  --compress         Compress output with gzip.')
	console.log('  --uncompress       Uncompress input with gzip.')
	console.log('  --help             Display this usage information.')
}
