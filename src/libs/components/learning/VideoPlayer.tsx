'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '@/libs/errors';

const ASK_AFTER_SECONDS = 8 * 60;
const ANSWER_SECONDS = 60;
const REPORT_SECONDS = 10;

/**
 * Plays inside the page. It pauses in a hidden tab and asks from time to time whether someone is there.
 * Only a video lesson passes `onPlayed`: it reports the seconds that were really played, without the skipped ones.
 */
export function VideoPlayer({
	getUrl,
	startAt = 0,
	onPlayed,
}: {
	getUrl: () => Promise<string | undefined>;
	startAt?: number;
	onPlayed?: (from: number, to: number) => Promise<unknown>;
}) {
	const video = useRef<HTMLVideoElement>(null);
	const load = useRef(getUrl);
	const watched = useRef(0);
	const position = useRef(startAt);
	const send = useRef(onPlayed);
	const played = useRef({ from: 0, to: 0, isStarted: false });
	const waiting = useRef<{ from: number; to: number }[]>([]);
	const queue = useRef(Promise.resolve());
	const [isUnsaved, setUnsaved] = useState(false);
	const [url, setUrl] = useState<string>();
	const [error, setError] = useState('');
	const [isAsking, setAsking] = useState(false);

	const start = useCallback(async () => {
		setError('');
		try {
			setUrl(await load.current());
		} catch (reason) {
			setError(errorMessage(reason));
		}
	}, []);

	/** Sent one after another. A piece that could not be sent waits and goes out together with the next one. */
	const report = useCallback(() => {
		const { from, to } = played.current;
		if (!send.current || to <= from) return;
		const last = waiting.current.at(-1);
		if (last?.to === from) last.to = to;
		else waiting.current.push({ from, to });
		played.current.from = to;
		queue.current = queue.current.then(async () => {
			const piece = waiting.current.shift();
			if (!piece) return;
			try {
				await send.current?.(piece.from, piece.to);
				setUnsaved(false);
			} catch {
				waiting.current.unshift(piece);
				setUnsaved(true);
			}
		});
	}, []);

	useEffect(() => {
		// Asking for the address is the external work this effect exists for.
		// eslint-disable-next-line react-hooks/set-state-in-effect
		void start();
		const onHide = () => document.hidden && video.current?.pause();
		document.addEventListener('visibilitychange', onHide);
		const timer = setInterval(() => {
			const element = video.current;
			if (!element || element.paused) return;
			watched.current += 1;
			if (watched.current % REPORT_SECONDS === 0) report();
			if (watched.current === ASK_AFTER_SECONDS) {
				setAsking(true);
				// The question is part of the page, so it cannot be seen over a full screen.
				if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
			}
			if (watched.current >= ASK_AFTER_SECONDS + ANSWER_SECONDS) element.pause();
		}, 1000);
		return () => {
			document.removeEventListener('visibilitychange', onHide);
			clearInterval(timer);
			report();
		};
	}, [start, report]);

	const answer = () => {
		watched.current = 0;
		setAsking(false);
		void video.current?.play();
	};

	if (error) {
		return (
			<div role="alert">
				<p className="error">{error}</p>
				<button className="btn" onClick={() => void start()}>
					Load the video again
				</button>
			</div>
		);
	}
	return (
		<div className="player">
			<video
				ref={video}
				src={url}
				controls
				playsInline
				controlsList="nodownload"
				onPlay={(event) => {
					if (isAsking) answer(); // pressing play is an answer too
					if (played.current.isStarted) return;
					const at = event.currentTarget.currentTime;
					played.current = { from: at, to: at, isStarted: true };
					void send.current?.(at, at).catch(() => {}); // the API counts time from this moment
				}}
				onTimeUpdate={(event) => {
					const { currentTime, seeking } = event.currentTarget;
					position.current = currentTime;
					if (!seeking && currentTime > played.current.to) played.current.to = currentTime;
				}}
				onPause={report}
				onSeeking={report}
				onSeeked={(event) => {
					const at = event.currentTarget.currentTime;
					Object.assign(played.current, { from: at, to: at });
				}}
				onLoadedMetadata={(event) => (event.currentTarget.currentTime = position.current)} // after a new address
				onError={() => url && setError('The video stopped loading. Its address may have expired.')}
			/>
			{isUnsaved && (
				<p className="player__note" role="status">
					Your progress is not saved now. Check your connection and keep the page open.
				</p>
			)}
			{isAsking && (
				<div className="player__ask" role="alertdialog" aria-label="Are you still watching?">
					<p>Are you still watching this lesson?</p>
					<button className="btn btn--primary" onClick={answer} autoFocus>
						Keep watching
					</button>
				</div>
			)}
		</div>
	);
}
