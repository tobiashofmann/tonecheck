import { PropertyBindingInfo } from "sap/ui/base/ManagedObject";
import { $ControlSettings } from "sap/ui/core/Control";

declare module "./StepIndicator" {

    /**
     * Interface defining the settings object used in constructor calls
     */
    interface $StepIndicatorSettings extends $ControlSettings {
        steps?: (object | null) | PropertyBindingInfo | `{${string}}`;
        text?: string | PropertyBindingInfo;
    }

    export default interface StepIndicator {

        // property: steps

        /**
         * Gets current value of property "steps".
         *
         * Default value is: []
         * @returns Value of property "steps"
         */
        getSteps(): object | null;

        /**
         * Sets a new value for property "steps".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: []
         * @param [steps=[]] New value for property "steps"
         * @returns Reference to "this" in order to allow method chaining
         */
        setSteps(steps: object | null): this;

        // property: text

        /**
         * Gets current value of property "text".
         *
         * Default value is: ""
         * @returns Value of property "text"
         */
        getText(): string;

        /**
         * Sets a new value for property "text".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: ""
         * @param [text=""] New value for property "text"
         * @returns Reference to "this" in order to allow method chaining
         */
        setText(text: string): this;
    }
}
