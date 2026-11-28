import { PropertyBindingInfo } from "sap/ui/base/ManagedObject";
import { $ControlSettings } from "sap/ui/core/Control";

declare module "./AxisTicks" {

    /**
     * Interface defining the settings object used in constructor calls
     */
    interface $AxisTicksSettings extends $ControlSettings {
        ticks?: (object | null) | PropertyBindingInfo | `{${string}}`;
    }

    export default interface AxisTicks {

        // property: ticks

        /**
         * Gets current value of property "ticks".
         *
         * Default value is: []
         * @returns Value of property "ticks"
         */
        getTicks(): object | null;

        /**
         * Sets a new value for property "ticks".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: []
         * @param [ticks=[]] New value for property "ticks"
         * @returns Reference to "this" in order to allow method chaining
         */
        setTicks(ticks: object | null): this;
    }
}
