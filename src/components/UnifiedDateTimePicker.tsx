import * as React from "react";
import { format, startOfToday } from "date-fns";
import { Calendar as CalendarIcon, ChevronUp, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Label } from "@/components/ui/label";

interface UnifiedDateTimePickerProps {
    date: Date | undefined;
    time: string; // Format: "HH:mm:00 AM/PM"
    onDateChange: (date: Date | undefined) => void;
    onTimeChange: (time: string) => void;
}

export function UnifiedDateTimePicker({
    date,
    time,
    onDateChange,
    onTimeChange
}: UnifiedDateTimePickerProps) {
    const [open, setOpen] = React.useState(false);
    const [tempDate, setTempDate] = React.useState<Date | undefined>(date);

    // Time state
    const [hour, setHour] = React.useState("12");
    const [minute, setMinute] = React.useState("00");
    const [period, setPeriod] = React.useState("AM");

    // Initialize state when opening
    React.useEffect(() => {
        if (open) {
            setTempDate(date || new Date());
            if (time) {
                // Expected "12:30:00 PM"
                const [timePart, periodPart] = time.split(" ");
                if (timePart && periodPart) {
                    const [h, m] = timePart.split(":");
                    setHour(h);
                    setMinute(m);
                    setPeriod(periodPart);
                }
            }
        }
    }, [open, date, time]);

    const handleOk = () => {
        onDateChange(tempDate);
        onTimeChange(`${hour}:${minute}:00 ${period}`);
        setOpen(false);
    };

    const handleCancel = () => {
        setOpen(false);
    };

    const incrementHour = () => {
        let h = parseInt(hour, 10);
        h = h === 12 ? 1 : h + 1;
        setHour(h.toString().padStart(2, "0"));
    };

    const decrementHour = () => {
        let h = parseInt(hour, 10);
        h = h === 1 ? 12 : h - 1;
        setHour(h.toString().padStart(2, "0"));
    };

    const incrementMinute = () => {
        let m = parseInt(minute, 10);
        m = m === 59 ? 0 : m + 1;
        setMinute(m.toString().padStart(2, "0"));
    };

    const decrementMinute = () => {
        let m = parseInt(minute, 10);
        m = m === 0 ? 59 : m - 1;
        setMinute(m.toString().padStart(2, "0"));
    };

    const togglePeriod = () => {
        setPeriod(prev => prev === "AM" ? "PM" : "AM");
    };

    // Helper for spinner button
    const SpinnerButton = ({ onClick, icon: Icon }: { onClick: () => void, icon: any }) => (
        <button
            type="button"
            onClick={onClick}
            className="p-0.5 hover:bg-accent rounded-sm text-muted-foreground hover:text-foreground transition-colors"
        >
            <Icon className="h-3 w-3" />
        </button>
    );

    const formatDisplay = () => {
        if (!date) return "Pick date & time";
        return `${format(date, "MMM d, yyyy")}, ${time?.replace(":00 ", " ") || "Time not set"}`;
    };

    return (
        <div className="space-y-2">
            <Label>Schedule Date & Time <span className="text-destructive">*</span></Label>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        className={cn(
                            "w-full justify-start text-left font-normal",
                            !date && "text-muted-foreground"
                        )}
                    >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formatDisplay()}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 border-none shadow-xl rounded-xl overflow-hidden" align="center" sideOffset={8}>
                    {/* Container width adapted for mobile but large enough for touch targets */}
                    <div className="flex flex-col bg-card w-[300px] xs:w-[320px]">
                        <Calendar
                            mode="single"
                            selected={tempDate}
                            onSelect={setTempDate}
                            disabled={{ before: startOfToday() }}
                            fromDate={startOfToday()}
                            initialFocus
                            className="p-3 pointer-events-auto w-full flex justify-center"
                            classNames={{
                                day_selected: "bg-orange-500 text-white hover:bg-orange-500 hover:text-white focus:bg-orange-500 focus:text-white",
                                day_today: "bg-accent text-accent-foreground",
                                cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                                day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 hover:bg-muted rounded-md transition-colors",
                                head_cell: "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
                                caption: "flex justify-center pt-1 relative items-center",
                            }}
                        />

                        {/* Divider */}
                        <div className="h-px bg-border mx-4" />

                        {/* Time Picker Section */}
                        <div className="p-4 flex flex-col gap-4">
                            {/* Time Inputs Row */}
                            <div className="flex items-center justify-between gap-2">
                                {/* Hour Input with Internal Spinners */}
                                <div className="flex-1 border rounded-md h-9 relative bg-background focus-within:ring-2 focus-within:ring-orange-500 hover:border-orange-500/50 transition-all flex items-center overflow-hidden">
                                    <input
                                        type="text"
                                        value={hour}
                                        onChange={(e) => {
                                            let val = e.target.value.replace(/[^0-9]/g, '');
                                            if (val.length > 2) val = val.slice(0, 2);
                                            setHour(val);
                                        }}
                                        onBlur={() => {
                                            let h = parseInt(hour || "12", 10);
                                            if (isNaN(h) || h < 1) h = 1;
                                            if (h > 12) h = 12;
                                            setHour(h.toString().padStart(2, "0"));
                                        }}
                                        className="w-full h-full text-center text-base font-medium bg-transparent border-none outline-none pl-3"
                                    />
                                    <div className="flex flex-col border-l h-full shrink-0 w-5">
                                        <button onClick={incrementHour} className="flex-1 flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground active:bg-orange-100 transition-colors">
                                            <ChevronUp className="h-2.5 w-2.5" />
                                        </button>
                                        <button onClick={decrementHour} className="flex-1 flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground border-t active:bg-orange-100 transition-colors">
                                            <ChevronDown className="h-2.5 w-2.5" />
                                        </button>
                                    </div>
                                </div>

                                <span className="text-lg font-bold text-muted-foreground/40 pb-0.5">:</span>

                                {/* Minute Input with Internal Spinners */}
                                <div className="flex-1 border rounded-md h-9 relative bg-background focus-within:ring-2 focus-within:ring-orange-500 hover:border-orange-500/50 transition-all flex items-center overflow-hidden">
                                    <input
                                        type="text"
                                        value={minute}
                                        onChange={(e) => {
                                            let val = e.target.value.replace(/[^0-9]/g, '');
                                            if (val.length > 2) val = val.slice(0, 2);
                                            setMinute(val);
                                        }}
                                        onBlur={() => {
                                            let m = parseInt(minute || "00", 10);
                                            if (isNaN(m) || m < 0) m = 0;
                                            if (m > 59) m = 59;
                                            setMinute(m.toString().padStart(2, "0"));
                                        }}
                                        className="w-full h-full text-center text-base font-medium bg-transparent border-none outline-none pl-3"
                                    />
                                    <div className="flex flex-col border-l h-full shrink-0 w-5">
                                        <button onClick={incrementMinute} className="flex-1 flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground active:bg-orange-100 transition-colors">
                                            <ChevronUp className="h-2.5 w-2.5" />
                                        </button>
                                        <button onClick={decrementMinute} className="flex-1 flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground border-t active:bg-orange-100 transition-colors">
                                            <ChevronDown className="h-2.5 w-2.5" />
                                        </button>
                                    </div>
                                </div>

                                <span className="text-lg font-bold text-muted-foreground/40 pb-0.5">:</span>

                                {/* Period Input with Internal Spinners */}
                                <div className="flex-1 border rounded-md h-9 relative bg-background focus-within:ring-2 focus-within:ring-orange-500 hover:border-orange-500/50 transition-all flex items-center overflow-hidden">
                                    <input
                                        type="text"
                                        value={period}
                                        readOnly
                                        className="w-full h-full text-center text-base font-medium bg-transparent border-none outline-none cursor-pointer pl-3"
                                        onClick={togglePeriod}
                                    />
                                    <div className="flex flex-col border-l h-full shrink-0 w-5">
                                        <button onClick={togglePeriod} className="flex-1 flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground active:bg-orange-100 transition-colors">
                                            <ChevronUp className="h-2.5 w-2.5" />
                                        </button>
                                        <button onClick={togglePeriod} className="flex-1 flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground border-t active:bg-orange-100 transition-colors">
                                            <ChevronDown className="h-2.5 w-2.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-between items-center pt-2">
                                <span className="text-[10px] text-muted-foreground/60 font-mono">UTC+05:30</span>
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" onClick={handleCancel} className="h-8 px-3 text-xs border-muted hover:bg-muted/50">Cancel</Button>
                                    <Button size="sm" onClick={handleOk} className="h-8 px-4 text-xs bg-orange-500 hover:bg-orange-600 text-white font-medium shadow-sm transition-all active:scale-95">OK</Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}
