;(() => {
	let recordsList

	document.addEventListener('DOMContentLoaded', init, false)

	function init() {
		const btn = document.querySelectorAll('[rel*=js-btn]')[0]
		recordsList = document.querySelectorAll('[rel*=js-records-list]')[0]
		btn.addEventListener('click', getRecords, false)
	}

	function renderRecords(records) {
		const transforms = {
			row: {
				'<>': 'tr',
				html: '<td>${something}</td><td>${other}</td>',
			},
			table: {
				'<>': 'table',
				border: '1',
				cellPadding: '10',
				html: () => {
					return `<tr><td>Something</td><td>Other</td></tr>
						${json2html.transform(records, transforms.row)}
					`
				},
			},
		}

		recordsList.innerHTML = json2html.transform({}, transforms.table)
	}

	async function getRecords() {
		recordsList.innerHTML = '...'

		const result = await fetch('/get-records')
		if (result?.ok) {
			const records = await result.json()
			if (records && records.length > 0) renderRecords(records)
		}
	}
})()
