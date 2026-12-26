'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { UPDATE_SETTINGS } from '@/apollo/mutations';
import { GET_MY_UNIVERSITY } from '@/apollo/queries';
import { formatPlainDate } from '@/libs/config';
import { toast } from '@/libs/feedback';
import type { University } from '@/libs/types';
import { EntityForm } from '../common/EntityForm';
import { Failed, Loading } from '../common/ui';
import { Gate } from './Gate';

export function Settings() {
	return (
		<Gate need="MANAGE_SETTINGS">
			<Loaded />
		</Gate>
	);
}

function Loaded() {
	const { data, error, refetch } = useQuery(GET_MY_UNIVERSITY);
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	return data ? <Form university={data.getMyUniversity} /> : <Loading />;
}

function Form({ university }: { university: University }) {
	const { universityPolicy: policy, universityContract: contract } = university;
	const [colors, setColors] = useState(university.universitySubjectColors);
	const [update] = useMutation(UPDATE_SETTINGS, { refetchQueries: [GET_MY_UNIVERSITY] });
	const save = async (input: Record<string, unknown>) => {
		await update({ variables: { input } });
		toast('Settings saved');
	};

	return (
		<div className="page page--narrow">
			<div>
				<h1>{university.universityName}</h1>
				<p className="lead">
					Short code {university.universityCode}. Contract until {formatPlainDate(contract.endedAt)}, up to{' '}
					{contract.maxStudents} students.
				</p>
			</div>
			<section className="split">
				<h2>Contacts</h2>
				<EntityForm
					fields={[
						{ name: 'universityAddress', label: 'Address', maxLength: 300, isOptional: true },
						{ name: 'universityEmail', label: 'Email', type: 'email', isOptional: true },
						{ name: 'universityPhone', label: 'Phone', type: 'tel', minLength: 5, maxLength: 20, isOptional: true },
						{ name: 'universityTimezone', label: 'Time zone', hint: 'For example Asia/Tashkent' },
					]}
					values={{ ...university, universityPolicy: undefined, universityContract: undefined }}
					action="Save contacts"
					onSubmit={save}
				/>
			</section>
			<section className="split">
				<h2>Colours of subjects</h2>
				<EntityForm fields={[]} action="Save colours" onSubmit={() => save({ universitySubjectColors: colors })}>
					<p className="muted">Each subject gets one of them for the header of its page. The rest stays white.</p>
					<div className="swatches">
						{colors.map((color, index) => (
							<input
								key={index}
								type="color"
								aria-label={`Colour ${index + 1}`}
								value={color.toLowerCase()}
								onChange={(event) =>
									setColors(colors.map((item, at) => (at === index ? event.target.value.toUpperCase() : item)))
								}
							/>
						))}
					</div>
				</EntityForm>
			</section>
			<section className="split">
				<h2>Rules</h2>
				<EntityForm
					fields={[
						{ name: 'minCredits', label: 'Fewest credits in a semester', type: 'number', min: 0, max: 60 },
						{ name: 'maxCredits', label: 'Most credits in a semester', type: 'number', min: 1, max: 60 },
						{ name: 'lateAfterMinutes', label: 'Late after, minutes', type: 'number', min: 0, max: 120 },
						{ name: 'passingScore', label: 'Passing score of a subject', type: 'number', min: 0, max: 100 },
						{ name: 'allowRetake', label: 'Students may take a passed subject again', type: 'check' },
						{ name: 'showStudentNo', label: 'Classmates see student IDs', type: 'check' },
						{ name: 'readOnDownload', label: 'A downloaded material counts as read', type: 'check' },
					]}
					values={{ ...policy }}
					action="Save rules"
					onSubmit={async (values) => {
						if (Number(values.minCredits) > Number(values.maxCredits)) {
							throw new Error('The fewest credits cannot be more than the most.');
						}
						await save({ universityPolicy: values });
					}}
				/>
			</section>
		</div>
	);
}
