import { PropertyBindingInfo } from "sap/ui/base/ManagedObject";
import { $SliderSettings } from "sap/m/Slider";

declare module "./FrequencySlider" {

    /**
     * Interface defining the settings object used in constructor calls
     */
    interface $FrequencySliderSettings extends $SliderSettings {
        valueText?: string | PropertyBindingInfo;
    }

    export default interface FrequencySlider {

        // property: valueText

        /**
         * Gets current value of property "valueText".
         *
         * Default value is: ""
         * @returns Value of property "valueText"
         */
        getValueText(): string;

        /**
         * Sets a new value for property "valueText".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: ""
         * @param [valueText=""] New value for property "valueText"
         * @returns Reference to "this" in order to allow method chaining
         */
        setValueText(valueText: string): this;
    }
}
