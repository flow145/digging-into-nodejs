#!/usr/bin/env node

import { createServer } from 'node:http'
import { join } from 'node:path'
import { promisify } from 'node:util'
import express from 'express'
import morgan from 'morgan'
import sqlite3 from 'sqlite3'

const DB_PATH = join(import.meta.dirname, 'my.db')
const WEB_PATH = join(import.meta.dirname, 'web')
const HTTP_PORT = 8039

const delay = promisify(setTimeout)

const app = express()
app.use(morgan('dev'))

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

const server = createServer(app)

main()

function main() {
	app.get('/get-records', async (_req, res) => {
		await delay(100)
		const records = (await getAllRecords()) || []
		res.json(records)
	})

	app.use((req, _res, next) => {
		if (/^\/(?:index\/?)?(?:[?#].*$)?$/.test(req.url)) {
			req.url = '/index.html'
		} else if (/^\/js\/.+$/.test(req.url)) {
			next()
			return
		} else if (/^\/(?:[\w\d]+)(?:[/?#].*$)?$/.test(req.url)) {
			const [, basename] = req.url.match(/^\/([\w\d]+)(?:[/?#].*$)?$/)
			req.url = `${basename}.html`
		}

		next()
	})

	app.use(
		express.static(WEB_PATH, {
			maxAge: 100,
			setHeaders(res) {
				res.setHeader('Server', 'Node Workshop: ex6')
			},
		}),
	)

	server.listen(HTTP_PORT)
	console.log(`Listening on http://localhost:${HTTP_PORT}...`)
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
