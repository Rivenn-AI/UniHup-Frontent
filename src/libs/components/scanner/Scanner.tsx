'use client';

import { useEffect, useState } from 'react';
import { activate, type Identity, readIdentity } from '@/libs/scanner';
import { EntityForm } from '../common/EntityForm';
import { Logo } from '../common/ui';
import { Kiosk } from './Kiosk';

const isSupported = () =>
	typeof indexedDB !== 'undefined' && !!globalThis.crypto?.subtle && !!navigator.mediaDevices?.getUserMedia;

/** The page of the tablet at a classroom door. It has its own key and never uses a member's account. */
export function Scanner() {
	const [identity, setIdentity] = useState<Identity | null | 'closed'>();

	useEffect(() => {
		const load = async () => {
			if (!isSupported()) return 'closed';
			return (await readIdentity()) ?? null;
		};
		load()
			.then(setIdentity)
			.catch(() => setIdentity('closed'));
	}, []);

	if (identity === undefined) return <main className="scanner" aria-busy="true" />;
	if (identity === 'closed') {
		return (
			<main className="entry">
				<div className="entry__form">
					<h1>The scanner cannot run here</h1>
					<p>Open this page over https in an up-to-date Chrome, Edge or Safari, and not in a private window.</p>
				</div>
			</main>
		);
	}
	if (identity) return <Kiosk identity={identity} onForget={() => setIdentity(null)} />;
	return (
		<main className="entry">
			<div className="entry__form">
				<p className="entry__logo">
					<Logo height={96} />
				</p>
				<h1>Set up this scanner</h1>
				<p>An administrator gets both values on the Scanners page.</p>
				<EntityForm
					fields={[
						{ name: 'deviceId', label: 'Scanner ID', pattern: '[0-9a-f]{24}', hint: '24 letters and numbers' },
						{ name: 'activationCode', label: 'Activation code', maxLength: 64 },
					]}
					action="Start scanner"
					onSubmit={async ({ deviceId, activationCode }) =>
						setIdentity(await activate(String(deviceId), String(activationCode)))
					}
				/>
			</div>
		</main>
	);
}
