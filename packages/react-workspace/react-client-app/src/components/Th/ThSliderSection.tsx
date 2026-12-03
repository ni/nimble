import { OkThSlider } from '@ni/ok-react/th/slider';
import { SubContainer } from '../SubContainer';

export function ThSliderSection(): React.JSX.Element {
    return (
        <SubContainer label="Th Slider">
            <OkThSlider aria-label="Example slider" min={0} max={10} value="4"></OkThSlider>
        </SubContainer>
    );
}
