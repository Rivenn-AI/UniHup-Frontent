'use client';

import { useMutation } from '@apollo/client/react';
import { useState } from 'react';
import { CREATE_CONTACT } from '@/apollo/mutations';
import { EntityForm, type FormField, type Values } from '../common/EntityForm';

const fields: FormField[] = [
	{ name: 'contactName', label: 'Your name', minLength: 2, maxLength: 100 },
	{ name: 'contactUniversity', label: 'University', minLength: 2, maxLength: 150 },
	{ name: 'contactEmail', label: 'Email', type: 'email', maxLength: 254 },
	{ name: 'contactPhone', label: 'Phone', type: 'tel', minLength: 5, maxLength: 20, isOptional: true },
	{
		name: 'contactMessage',
		label: 'Message',
		type: 'textarea',
		hint: 'For example how many students you have and when you want to start.',
		minLength: 10,
		maxLength: 2000,
	},
];

export function ContactForm() {
	const [send] = useMutation(CREATE_CONTACT);
	const [sentTo, setSentTo] = useState('');
	const submit = async (values: Values) => {
		const { data } = await send({ variables: { input: values } });
		if (!data?.createContact) throw new Error('Your request was not sent. Try again.');
		setSentTo(String(values.contactEmail));
	};
	if (sentTo) {
		return (
			<div className="welcome__sent" role="status">
				<h3>Your request is sent</h3>
				<p>We will answer to {sentTo}.</p>
			</div>
		);
	}
	return <EntityForm fields={fields} action="Send request" onSubmit={submit} />;
}
