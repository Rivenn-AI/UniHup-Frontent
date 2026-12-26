import { formatDay } from '@/libs/config';
import { useMember } from '@/libs/hooks/useMember';

/** The top of Home for everybody: the date and whose pages these are. */
export function Hello() {
	const { memberFullName } = useMember();
	return (
		<div className="home__hello">
			<p className="muted">{formatDay(new Date())}</p>
			<h1 title={memberFullName}>Hi, {memberFullName}</h1>
		</div>
	);
}
