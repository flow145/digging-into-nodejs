#!/usr/bin/env node

import { readFile } from 'node:fs'
import { join, resolve } from 'node:path'
import getStdin from 'get-stdin'
import minimist from 'minimist'

const BASE_PATH = resolve(process.env.BASE_PATH || import.meta.dirname)

const args = minimist(process.argv.slice(2), {
	boolean: ['help', 'in'],
	string: ['file'],
})

if (args.help) printHelp()
else if (args.in || args._.includes('-')) getStdin().then(processFile).catch(printError)
else if (args.file)
	readFile(join(BASE_PATH, args.file), 'utf8', (err, fileContent) => {
		if (err) printError(err.toString())
		else processFile(fileContent.toString())
	})
else printError('Incorrect usage', true)

function processFile(contents) {
	const processed = contents.toUpperCase()
	process.stdout.write(processed)
}

function printError(msg, includeHelp = false) {
	console.error(msg)
	if (includeHelp) {
		console.log('')
		printHelp()
	}
}

function printHelp() {
	console.log('Usage: ./ex1.js --file={FILENAME}')
	console.log('Options:')
	console.log('  --file={FILENAME}  Process the file.')
	console.log('  --in, -            Process STDIN.')
	console.log('  --help             Display this usage information.')
}
