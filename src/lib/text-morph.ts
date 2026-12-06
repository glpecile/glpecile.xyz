import { MorphController } from "torph";

export const textMorphOptions = {
	duration: 200,
	ease: "cubic-bezier(0.23, 1, 0.32, 1)",
	respectReducedMotion: true,
};

export function createTextMorph(element: HTMLElement) {
	const controller = new MorphController();
	controller.attach(element, textMorphOptions);
	controller.update(element.textContent ?? "");

	return (text: string, animate = true) => {
		controller.configure({ ...textMorphOptions, disabled: !animate });
		controller.update(text);
	};
}
