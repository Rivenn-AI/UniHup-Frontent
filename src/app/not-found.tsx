import Link from 'next/link';

export default function NotFound() {
	return (
		<main className="page">
			<div className="empty">
				<h1>This page does not exist</h1>
				<p>The address may be mistyped, or the page was moved.</p>
				<Link className="btn btn--primary" href="/">
					Go to the home page
				</Link>
			</div>
		</main>
	);
}
