#!/usr/bin/env node

import { createServer } from 'node:http'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { Server } from 'node-static-alias'
import sqlite3 from 'sqlite3'

const DB_PATH = join(import.meta.dirname, 'my.db')
const WEB_PATH = join(import.meta.dirname, 'web')
const HTTP_PORT = 8039

const _delay = promisify(setTimeout)

const myDB = new sqlite3.Database(DB_PATH)
const sql3 = {
	run(...args) {
		return new Promise((resolve, reject) => {
			myDB.run(...args, (err) => {
				if (err) reject(err)
				else resolve(this)
			})
		})
	},
	get: promisify(myDB.get.bind(myDB)),
	all: promisify(myDB.all.bind(myDB)),
	exec: promisify(myDB.exec.bind(myDB)),
}

const fileServer = new Server(WEB_PATH, {
	cache: 100,
	serverInfo: 'Node Workshop: ex5',
	alias: [
		{
			match: /^\/(?:index\/?)?(?:[?#].*$)?$/,
			serve: 'index.html',
			force: true,
		},
		{
			match: /^\/js\/.+$/,
			serve: '<% absPath %>',
			force: true,
		},
		{
			match: /^\/(?:[\w\d]+)(?:[\/?#].*$)?$/,
			serve: (params) => `${params.basename}.html`,
		},
		{
			match: /[^]/,
			serve: '404.html',
		},
	],
})

const server = createServer(handleRequest)

main()

function main() {
	server.listen(HTTP_PORT)
	console.log(`Listening on http://localhost:${HTTP_PORT}...`)
}

async function handleRequest(req, res) {
	if (req.url === '/get-records') {
		const records = (await getAllRecords()) || []

		res.writeHead(200, {
			'Content-Type': 'application/json',
			'Cache-Control': 'no-cache',
		})
		res.end(JSON.stringify(records))
	} else fileServer.serve(req, res)
}

async function getAllRecords() {
	return await sql3.all(
		`
      SELECT
        Something.data AS "something",
        Other.data AS "other"
      FROM
        Something
        JOIN Other ON (Something.otherID = Other.id)
      ORDER BY
        Other.id DESC, Something.data
		`,
	)
}
