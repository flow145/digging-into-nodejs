#!/usr/bin/env node

import { spawn } from 'node:child_process'
import { promisify } from 'node:util'

const HTTP_PORT = 8039
const MAX_CHILDREN = 5

const delay = promisify(setTimeout)

main().catch(console.error)

async function main() {
	console.log(`Load testing http://localhost:${HTTP_PORT}...`)

	while (true) {
		process.stdout.write(`Trying to spawn ${MAX_CHILDREN} children...`)

		const children = []

		for (let i = 0; i < MAX_CHILDREN; i += 1) {
			children.push(spawn('node', ['ex7-child.js']))
		}

		let responses = children.map(
			(child) =>
				new Promise((resolve, reject) => {
					child.on('exit', (code) => {
						if (code === 0) resolve(true)
						else reject(false)
					})
				}),
		)

		responses = await Promise.all(responses)

		console.log(responses.every(Boolean) ? 'Success!' : 'Failure!')

		await delay(500)
	}
}
