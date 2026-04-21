#!/usr/bin/env node

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import minimist from 'minimist'
import sqlite3 from 'sqlite3'

const DB_PATH = join(import.meta.dirname, 'my.db')
const DB_SQL_PATH = join(import.meta.dirname, 'mydb.sql')

const args = minimist(process.argv.slice(2), {
	string: ['other'],
})

let sql3

main().catch(console.error)

async function main() {
	if (!args.other) {
		printError("Missing '--other=...'")
		return
	}

	const myDB = new sqlite3.Database(DB_PATH)
	sql3 = {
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

	const initSQL = readFileSync(DB_SQL_PATH, 'utf-8')
	await sql3.exec(initSQL)

	const something = Math.trunc(Math.random() * 1e9)
	const otherID = await insertOrLookupOther(args.other)

	if (otherID) {
		const result = await insertSomething(otherID, something)
		if (result) {
			const records = await getAllRecords()
			if (records && records.length > 0) {
				console.table(records)
				return
			}
		}
	}

	printError('Oops!')
}

async function insertOrLookupOther(other) {
	let result = await sql3.get(
		`
			SELECT id
			FROM Other
			WHERE data = ?
		`,
		other,
	)

	if (result?.id) return result.id
	else {
		result = await sql3.run(
			`
			  INSERT INTO Other (data)
		  	VALUES (?)
		  `,
			other,
		)
		if (result?.lastID) return result.lastID
	}
}

async function insertSomething(otherID, something) {
	const result = await sql3.run(
		`
			INSERT INTO Something (otherID, data)
			VALUES (?, ?)
		`,
		otherID,
		something,
	)

	return Boolean(result)
}

async function getAllRecords() {
	const result = await sql3.all(
		`
			SELECT Other.data AS 'other', Something.data AS 'something'
			FROM Something
			JOIN Other ON (Something.otherID = Other.id)
			ORDER BY Other.id DESC, Something.data
    `,
	)

	if (result && result.length > 0) return result
}

function printError(err) {
	if (err) {
		console.error(err.toString())
		console.log('')
	}
}
