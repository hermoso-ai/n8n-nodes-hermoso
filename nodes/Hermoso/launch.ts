import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import { callTool, shapeJob } from './GenericFunctions';

// Launch operations and the generic tool call. Each one is a single POST /v1/tools/{name}; a list operation
// returns one n8n item per row, everything else returns the tool's data with its plain-language answer.

const text = (v: unknown) => (v === undefined || v === null ? '' : String(v).trim());

const list = (v: unknown) =>
	text(v)
		.split(',')
		.map((x) => x.trim())
		.filter(Boolean);

/** One address stays a string; several become an array. The API accepts both. */
const oneOrMany = (v: unknown) => {
	const all = list(v);
	return all.length > 1 ? all : all[0];
};

function parseJson(
	ctx: IExecuteFunctions,
	raw: unknown,
	label: string,
	want: 'object' | 'array',
	i: number,
): unknown {
	if (raw === undefined || raw === null || raw === '') return undefined;
	let value = raw;
	if (typeof raw === 'string') {
		try {
			value = JSON.parse(raw);
		} catch {
			throw new NodeOperationError(ctx.getNode(), `'${label}' is not valid JSON`, {
				itemIndex: i,
				description:
					want === 'array'
						? 'Give a JSON array, e.g. [{"path":"index.html","content":"..."}].'
						: 'Give a JSON object, e.g. {"names":"yourbrand"}.',
			});
		}
	}
	if (want === 'array' && !Array.isArray(value)) {
		throw new NodeOperationError(ctx.getNode(), `'${label}' must be a JSON array`, {
			itemIndex: i,
		});
	}
	if (want === 'object' && (typeof value !== 'object' || value === null || Array.isArray(value))) {
		throw new NodeOperationError(ctx.getNode(), `'${label}' must be a JSON object`, {
			itemIndex: i,
		});
	}
	return value;
}

interface Plan {
	tool: string;
	args: IDataObject;
	/** For list operations: the key in data that holds the rows. */
	rows?: string;
	wait?: number;
	idempotencyKey?: string;
}

function plan(
	ctx: IExecuteFunctions,
	resource: string,
	operation: string,
	i: number,
	runKey: (given: unknown) => string,
): Plan {
	const p = (name: string, fallback: unknown = '') => ctx.getNodeParameter(name, i, fallback);
	const fail = (message: string, description: string) =>
		new NodeOperationError(ctx.getNode(), message, { itemIndex: i, description });

	if (resource === 'page') {
		const name = text(p('pageName'));
		if (operation === 'getAll') return { tool: 'list_pages', args: {}, rows: 'pages' };
		if (operation === 'get') {
			const o = p('getPageOptions', {}) as IDataObject;
			return {
				tool: 'get_page',
				args: {
					name,
					file: text(o.file) || undefined,
					version: text(o.file) && o.version ? o.version : undefined,
					platform: o.platform,
					campaign: text(o.campaign) || undefined,
					content: text(o.content) || undefined,
					path: text(o.path) || undefined,
				},
			};
		}
		if (operation === 'publish') {
			const f = p('publishFields', {}) as IDataObject;
			const html = text(p('html'));
			const files = parseJson(ctx, f.files, 'Files (JSON)', 'array', i) as
				| IDataObject[]
				| undefined;
			if (!html && !(files && files.length)) {
				throw fail(
					'Give HTML or files to publish',
					"Fill in 'HTML', or add 'Files (JSON)' under Additional Fields.",
				);
			}
			return {
				tool: 'publish_page',
				args: {
					name,
					html: html || undefined,
					files: files && files.length ? files : undefined,
					title: text(f.title) || undefined,
					note: text(f.note) || undefined,
					live: f.live,
					badge: f.badge,
					cookieBanner: f.cookieBanner,
				},
			};
		}
		if (operation === 'update') {
			const f = p('updateFields', {}) as IDataObject;
			const files = parseJson(ctx, f.files, 'Files (JSON)', 'array', i) as
				| IDataObject[]
				| undefined;
			const remove = list(f.remove);
			return {
				tool: 'update_page',
				args: {
					name,
					html: text(p('html')) || undefined,
					files: files && files.length ? files : undefined,
					remove: remove.length ? remove : undefined,
					replace: f.replace,
					live: f.live,
					setLive: f.setLive,
					badge: f.badge,
					cookieBanner: f.cookieBanner,
					title: text(f.title) || undefined,
					note: text(f.note) || undefined,
				},
			};
		}
		if (operation === 'unpublish') {
			return { tool: 'unpublish_page', args: { name, confirm: p('confirm', false) === true } };
		}
		if (operation === 'rollback') {
			const version = Number(p('rollbackVersion', 0));
			return { tool: 'rollback_page', args: { name, version: version > 0 ? version : undefined } };
		}
	}

	if (resource === 'domain') {
		if (operation === 'find') {
			const names = list(p('names'));
			if (!names.length)
				throw fail('Give a domain or a brand word', "Fill in 'Domains or Brand Word'.");
			return {
				tool: 'find_domain',
				args: { names: names.length > 1 ? names : names[0] },
				rows: 'results',
			};
		}
		if (operation === 'getAll') return { tool: 'list_domains', args: {}, rows: 'domains' };
		if (operation === 'connect' || operation === 'status') {
			return {
				tool: operation === 'connect' ? 'connect_domain' : 'domain_status',
				args: { name: text(p('pageName')), hostname: text(p('hostname')) },
			};
		}
		if (operation === 'buy') {
			const extra = p('buyFields', {}) as IDataObject;
			const registrant: IDataObject = {};
			for (const key of [
				'firstName',
				'lastName',
				'email',
				'phone',
				'address1',
				'city',
				'state',
				'zip',
				'country',
			]) {
				registrant[key] = text(p(key));
			}
			if (text(extra.companyName)) registrant.companyName = text(extra.companyName);
			return {
				tool: 'buy_domain',
				args: {
					domain: text(p('domain')),
					registrant,
					page: text(extra.page) || undefined,
					acceptRegistrationAgreement: p('acceptRegistrationAgreement', false) === true,
					confirm: p('confirm', false) === true,
				},
			};
		}
	}

	if (resource === 'domainMail') {
		if (operation === 'getAll') {
			const f = p('mailFilters', {}) as IDataObject;
			return {
				tool: 'list_domain_mail',
				args: {
					domain: text(f.domain) || undefined,
					address: text(f.address) || undefined,
					unansweredOnly: f.unansweredOnly,
					limit: f.limit,
				},
				rows: 'conversations',
			};
		}
		if (operation === 'send') {
			const f = p('mailFields', {}) as IDataObject;
			const attachments = list(f.attachments);
			return {
				tool: 'send_domain_mail',
				args: {
					from: text(p('from')),
					to: oneOrMany(p('to')),
					subject: text(p('subject')),
					text: text(p('text')),
					html: text(f.html) || undefined,
					cc: oneOrMany(f.cc),
					bcc: oneOrMany(f.bcc),
					fromName: text(f.fromName) || undefined,
					attachments: attachments.length ? attachments : undefined,
				},
				idempotencyKey: runKey(f.idempotencyKey),
			};
		}
		if (operation === 'setForwarding') {
			const remove = p('remove', false) === true;
			const to = text(p('forwardTo'));
			if (!remove && !to) throw fail("'Forward To' is empty", 'Give the inbox to forward to.');
			return {
				tool: 'set_email_forwarding',
				args: {
					domain: text(p('forwardDomain')),
					alias: text(p('alias')),
					to: to || undefined,
					remove: remove || undefined,
					confirm: remove ? p('confirm', false) === true : undefined,
				},
			};
		}
	}

	if (resource === 'business') {
		if (operation === 'status') return { tool: 'business_status', args: {} };
		if (operation === 'paymentsStatus') return { tool: 'payments_status', args: {} };
		if (operation === 'getPayments') {
			const f = p('paymentFilters', {}) as IDataObject;
			return {
				tool: 'list_site_payments',
				args: { name: text(f.name) || undefined, status: f.status, limit: f.limit },
				rows: 'payments',
			};
		}
		if (operation === 'start') {
			const f = p('businessFields', {}) as IDataObject;
			return {
				tool: 'start_business',
				args: {
					idea: text(p('idea')) || undefined,
					name: text(f.name) || undefined,
					domain: text(f.domain) || undefined,
					country: text(f.country) || undefined,
					budget: text(f.budget) || undefined,
				},
			};
		}
	}

	if (resource === 'tool' && operation === 'call') {
		const name = text(p('toolName'));
		if (!/^[a-z][a-z0-9_]*$/.test(name)) {
			throw fail(
				`'${name}' is not a Hermoso tool name`,
				'Tool names are lowercase with underscores, e.g. hermoso_credits. The list is at https://app.hermoso.ai/v1/tools.',
			);
		}
		const o = p('toolOptions', {}) as IDataObject;
		const args = (parseJson(ctx, p('toolArguments', '{}'), 'Arguments (JSON)', 'object', i) ??
			{}) as IDataObject;
		return {
			tool: name,
			args,
			wait: o.returnJob === true ? 0 : undefined,
			idempotencyKey: runKey(o.idempotencyKey),
		};
	}

	throw new NodeOperationError(
		ctx.getNode(),
		`The operation '${operation}' is not supported for '${resource}'`,
		{ itemIndex: i },
	);
}

export async function runLaunch(
	this: IExecuteFunctions,
	resource: string,
	operation: string,
	i: number,
	brand: string,
	runKey: (given: unknown) => string,
): Promise<IDataObject | IDataObject[]> {
	const step = plan(this, resource, operation, i, runKey);
	// The generic call passes the user's arguments through untouched; the named operations drop empty values.
	const answer = await callTool.call(this, step.tool, step.args, {
		brand,
		wait: step.wait,
		idempotencyKey: step.idempotencyKey,
		itemIndex: i,
		raw: resource === 'tool',
	});
	if (answer.job) return { ...shapeJob(answer.job), message: answer.text };
	if (step.rows) {
		const rows = answer.data[step.rows];
		if (Array.isArray(rows)) return rows as IDataObject[];
	}
	if (resource === 'tool') return { tool: step.tool, text: answer.text, data: answer.data };
	return { ...answer.data, message: answer.text };
}
