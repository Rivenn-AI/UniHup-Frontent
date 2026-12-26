'use client';

import { useState } from 'react';
import { errorMessage } from '@/libs/errors';
import { Field } from './ui';

type Value = string | number | boolean | string[] | null | undefined;
export type Values = Record<string, Value>;

export interface FormField {
	name: string;
	label: string;
	hint?: string;
	type?:
		| 'text'
		| 'textarea'
		| 'number'
		| 'date'
		| 'datetime'
		| 'time'
		| 'email'
		| 'tel'
		| 'url'
		| 'select'
		| 'check'
		| 'checks'
		| 'hidden';
	/** For select and checks. */
	options?: { value: string; label: string }[];
	isOptional?: boolean;
	/** The API can replace a saved text but not empty it, unless this is set. */
	canClear?: boolean;
	min?: number;
	max?: number;
	step?: number;
	minLength?: number;
	maxLength?: number;
	pattern?: string;
	/** Shown instead of a plain control, for example a select with options from the API. */
	render?: (props: { id: string; name: string; defaultValue: string; required: boolean }) => React.ReactNode;
}

const pad = (value: number) => String(value).padStart(2, '0');
/** ISO time to the local value of <input type="datetime-local">. */
export const toLocalInput = (value: string | number | Date) => {
	const date = new Date(value);
	const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
	return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const startValue = (field: FormField, value: Value) => {
	if (value == null) return '';
	if (field.type === 'datetime') return toLocalInput(String(value));
	if (field.type === 'date') return String(value).slice(0, 10);
	return String(value);
};

/** Empty fields are left out. A hidden field has no control of its own: another control fills it. */
const readValues = (form: FormData, fields: FormField[]) => {
	const result: Values = {};
	for (const { name, type } of fields) {
		if (type === 'check') result[name] = form.has(name);
		else if (type === 'checks') result[name] = form.getAll(name).map(String);
		else {
			const text = String(form.get(name) ?? '').trim();
			if (!text) continue;
			if (type === 'number') result[name] = Number(text);
			else result[name] = type === 'datetime' ? new Date(text).toISOString() : text;
		}
	}
	return result;
};

export function EntityForm({
	fields,
	values = {},
	action,
	onSubmit,
	children,
	isBlocked,
}: {
	fields: FormField[];
	values?: Values;
	action: string;
	onSubmit: (values: Values) => Promise<unknown>;
	children?: React.ReactNode;
	isBlocked?: boolean;
}) {
	const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });

	const submit = async (form: HTMLFormElement) => {
		setState({ busy: true });
		try {
			await onSubmit(readValues(new FormData(form), fields));
			setState({ busy: false });
		} catch (error) {
			setState({ busy: false, error: errorMessage(error) });
		}
	};

	return (
		<form
			className="form"
			onSubmit={(event) => {
				event.preventDefault();
				void submit(event.currentTarget);
			}}
		>
			{fields.map((field) => (
				<Control key={field.name} field={field} value={values[field.name]} />
			))}
			{children}
			{state.error && (
				<p className="error" role="alert">
					{state.error}
				</p>
			)}
			<button className="btn btn--primary" disabled={state.busy || isBlocked}>
				{action}
			</button>
		</form>
	);
}

function Control({ field, value }: { field: FormField; value: Value }) {
	const { name, label, type = 'text', options = [], hint } = field;
	const defaultValue = startValue(field, value);
	const required = !field.isOptional || (!!defaultValue && !field.canClear);
	if (type === 'hidden') return null;
	if (type === 'check') {
		return (
			<label className="check">
				<input type="checkbox" name={name} defaultChecked={!!value} />
				{label}
			</label>
		);
	}
	if (type === 'checks' && !field.render) {
		const chosen = Array.isArray(value) ? value : [];
		return (
			<fieldset className="checks">
				<legend>{label}</legend>
				{options.map((option) => (
					<label key={option.value}>
						<input type="checkbox" name={name} value={option.value} defaultChecked={chosen.includes(option.value)} />
						{option.label}
					</label>
				))}
			</fieldset>
		);
	}
	const { min, max, step, minLength, maxLength, pattern } = field;
	return (
		<Field label={!field.isOptional ? label : `${label} (optional)`} hint={hint}>
			{(props) => {
				if (field.render) return field.render({ id: props.id, name, defaultValue, required });
				const common = { ...props, name, defaultValue, required };
				if (type === 'textarea') return <textarea {...common} rows={5} minLength={minLength} maxLength={maxLength} />;
				if (type === 'select') {
					return (
						<select {...common}>
							<option value="">Choose</option>
							{options.map((option) => (
								<option key={option.value} value={option.value}>
									{option.label}
								</option>
							))}
						</select>
					);
				}
				return (
					<input
						{...common}
						type={type === 'datetime' ? 'datetime-local' : type}
						min={min}
						max={max}
						step={step ?? (type === 'number' ? 1 : undefined)}
						minLength={minLength}
						maxLength={maxLength}
						pattern={pattern}
						title={pattern ? hint : undefined}
					/>
				);
			}}
		</Field>
	);
}
