import jsQR from 'jsqr';
import { useCallback, useEffect, useRef, useState } from 'react';

const SCAN_EVERY_MS = 150;
/** A smaller picture is read faster and is still sharp enough for a phone held up close. */
const SCAN_WIDTH = 640;

const explain = (error: unknown) => {
	const name = error instanceof DOMException ? error.name : '';
	if (name === 'NotAllowedError') return 'The browser may not use the camera. Allow it in the settings of this page.';
	if (name === 'NotFoundError') return 'No camera was found on this device.';
	if (name === 'NotReadableError') return 'Another app is using the camera. Close it first.';
	return 'The camera did not start.';
};

/** Shows the camera and calls back with the text of every code it sees. */
export const useCamera = (onCode: (text: string) => void) => {
	const video = useRef<HTMLVideoElement>(null);
	const [error, setError] = useState('');
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		let stream: MediaStream | undefined;
		let timer: ReturnType<typeof setInterval>;
		let isActive = true;
		const canvas = document.createElement('canvas');
		const context = canvas.getContext('2d', { willReadFrequently: true });

		const read = () => {
			const element = video.current;
			if (!element?.videoWidth || !context || document.hidden) return;
			canvas.width = Math.min(SCAN_WIDTH, element.videoWidth);
			canvas.height = Math.round((canvas.width * element.videoHeight) / element.videoWidth);
			context.drawImage(element, 0, 0, canvas.width, canvas.height);
			const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
			const code = jsQR(data, width, height, { inversionAttempts: 'dontInvert' });
			if (code?.data) onCode(code.data);
		};
		const start = async () => {
			try {
				// The tablet hangs on the wall, so students stand in front of its screen.
				stream = await navigator.mediaDevices.getUserMedia({
					audio: false,
					video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
				});
				if (!isActive || !video.current) {
					stream.getTracks().forEach((track) => track.stop());
					return;
				}
				stream.getVideoTracks()[0].onended = () => setError('The camera was turned off.');
				video.current.srcObject = stream;
				await video.current.play();
				timer = setInterval(read, SCAN_EVERY_MS);
			} catch (reason) {
				if (isActive) setError(explain(reason));
			}
		};
		void start();
		return () => {
			isActive = false;
			clearInterval(timer);
			stream?.getTracks().forEach((track) => {
				track.onended = null;
				track.stop();
			});
		};
	}, [onCode, attempt]);

	const retry = useCallback(() => {
		setError('');
		setAttempt((before) => before + 1);
	}, []);
	return { video, error, retry };
};
