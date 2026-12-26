'use client';

import { useMutation } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { CREATE_DEVICE, RESET_DEVICE, UPDATE_DEVICE } from '@/apollo/mutations';
import { GET_DEVICES } from '@/apollo/queries';
import { formatDateTime, placeName } from '@/libs/config';
import { confirmAction } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import { useNow } from '@/libs/hooks/useNow';
import type { Device, DeviceActivation } from '@/libs/types';
import { EntitySelect } from '../common/EntitySelect';
import { SecretDialog } from '../common/SecretDialog';
import { EntityPage } from './EntityPage';
import { Gate } from './Gate';
import { classrooms } from './sources';

/** A scanner reports every minute, so three quiet minutes mean it is off. */
const ONLINE_MS = 3 * 60_000;

export function Devices() {
	const now = useNow();
	const [activation, setActivation] = useState<DeviceActivation | null>(null);

	const describe = (item: Device) => {
		if (item.deviceStatus === 'PENDING') return 'Waiting for activation';
		if (item.deviceStatus === 'BLOCK') return 'Blocked';
		if (!item.lastSeenAt) return 'Active, not seen yet';
		const isOnline = now - new Date(item.lastSeenAt).getTime() < ONLINE_MS;
		return isOnline ? 'Working' : `No signal since ${formatDateTime(item.lastSeenAt)}`;
	};

	return (
		<Gate need="MANAGE_DEVICES">
			<div className="page">
				<h1>Classroom scanners</h1>
				<p className="lead">
					A tablet with a camera at the classroom door. Add it here, then open{' '}
					<Link href="/scanner">the scanner page</Link> on the tablet and enter the code you get.
				</p>
				<EntityPage<Device>
					title="Scanners"
					noun="scanner"
					query={GET_DEVICES}
					search={{}}
					nameOf={(item) => item.deviceName}
					columns={[
						{
							label: 'Name',
							show: (item) => (
								<>
									{item.deviceName}
									<small>{item.deviceSerial}</small>
								</>
							),
						},
						{ label: 'Classroom', show: (item) => item.classroomData && placeName(item.classroomData) },
						{ label: 'State', show: describe },
					]}
					fields={(item) => [
						{ name: 'deviceName', label: 'Name', minLength: 2, maxLength: 100 },
						...(item
							? []
							: [{ name: 'deviceSerial', label: 'Serial number', hint: 'Printed on the tablet', maxLength: 100 }]),
						{
							name: 'classroomId',
							label: 'Classroom',
							render: (props) => (
								<EntitySelect
									{...props}
									source={classrooms}
									currentLabel={item?.classroomData ? placeName(item.classroomData) : undefined}
								/>
							),
						},
						...(item && item.deviceStatus !== 'PENDING'
							? [
									{
										name: 'deviceStatus',
										label: 'State',
										type: 'select' as const,
										options: [
											{ value: 'ACTIVE', label: 'Active' },
											{ value: 'BLOCK', label: 'Blocked, check-in does not work' },
											{ value: 'DELETE', label: 'Removed for good' },
										],
									},
								]
							: []),
					]}
					create={CREATE_DEVICE}
					update={UPDATE_DEVICE}
					onCreated={(result) => setActivation(result as DeviceActivation)}
					actions={(item) => <NewCode item={item} onDone={setActivation} />}
					emptyText="Without a scanner, teachers mark attendance by hand."
				/>
				{activation && (
					<SecretDialog
						title="Activate the scanner"
						note={`Enter both on the tablet. The code is shown only now and works once, until ${formatDateTime(activation.expiresAt)}.`}
						items={[
							{ label: 'Scanner ID', value: activation.deviceId },
							{ label: 'Activation code', value: activation.activationCode },
						]}
						onClose={() => setActivation(null)}
					/>
				)}
			</div>
		</Gate>
	);
}

function NewCode({ item, onDone }: { item: Device; onDone: (activation: DeviceActivation) => void }) {
	const [reset] = useMutation(RESET_DEVICE, { refetchQueries: [GET_DEVICES] });
	const { busy, run } = useAction();
	const ask = async () => {
		const sure = await confirmAction({
			title: `New code for ${item.deviceName}?`,
			body: 'The scanner stops working until the new code is entered on the tablet.',
			action: 'Create new code',
		});
		if (!sure) return;
		await run(async () => {
			const { data } = await reset({ variables: { deviceId: item._id } });
			if (data) onDone(data.resetDeviceByAdmin);
		});
	};
	return (
		<button className="link" disabled={busy} onClick={() => void ask()} aria-label={`New code for ${item.deviceName}`}>
			New code
		</button>
	);
}
