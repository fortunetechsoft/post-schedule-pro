import * as React from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface TimePickerProps {
    value: string;
    onChange: (time: string) => void;
    label?: string;
}

export function TimePicker({ value, onChange, label = "Schedule Time" }: TimePickerProps) {
    const [open, setOpen] = React.useState(false);
    const [selectedHour, setSelectedHour] = React.useState("12");
    const [selectedMinute, setSelectedMinute] = React.useState("00");
    const [selectedPeriod, setSelectedPeriod] = React.useState("AM");
    const [manualInput, setManualInput] = React.useState("");
    const [mode, setMode] = React.useState<"selector" | "manual">("selector");

    // Parse value on open
    React.useEffect(() => {
        if (value) {
            // Expected format: "12:30:00 PM"
            const [timePart, periodPart] = value.split(" ");
            if (timePart && periodPart) {
                const [h, m] = timePart.split(":");
                setSelectedHour(h);
                setSelectedMinute(m);
                setSelectedPeriod(periodPart);
                setManualInput(`${h}:${m} ${periodPart}`);
            }
        } else {
            // Default to now? or 12:00 AM
        }
    }, [value, open]);

    const hours = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, "0"));
    const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, "0"));
    const periods = ["AM", "PM"];

    const handleManualChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setManualInput(e.target.value);
    };

    const saveManual = () => {
        // Validate format like 12:00 AM, 12.00 AM, 12:00, 12.00 etc.
        // Allow dot or colon separator
        // Relaxed regex to capture hour, minute, and optional period
        const regex = /^(0?[1-9]|1[0-2])[:.]([0-5][0-9])(?:\s?(AM|PM))?$/i;

        // Also support 24h format loosely if user types 13:00, but let's stick to 12h as per UI

        if (regex.test(manualInput)) {
            let normalized = manualInput.toUpperCase().replace('.', ':');

            let [time, period] = normalized.split(" ");
            if (!period) {
                // If period missing, try to infer or split again if "AM" was attached without space
                if (normalized.includes("AM")) {
                    period = "AM";
                    time = normalized.replace("AM", "");
                } else if (normalized.includes("PM")) {
                    period = "PM";
                    time = normalized.replace("PM", "");
                } else {
                    // Default to AM or maybe PM if hour > 11 (Wait, logic is 12h here)
                    // If user entered 12:00 without period, default to PM? or AM? 
                    // Let's default to current period or AM if strictly following instruction
                    // But better to enforce AM/PM. 
                    // Let's just default AM if missing
                    period = selectedPeriod || "AM";
                }
            }

            // Ensure space before period
            if (!normalized.includes(" ")) {
                normalized = `${time} ${period}`;
            }

            const [h, m] = time.trim().split(":");
            if (h && m && period) {
                // Normalize hour/minute
                const hour = h.padStart(2, '0');
                const minute = m.padStart(2, '0');
                onChange(`${hour}:${minute}:00 ${period}`);
                setOpen(false);
                return;
            }
        }

        // Fallback/Error: If regex failed, user might have typed something weird.
        // Let's try basic loose parsing
        try {
            const clean = manualInput.replace(/\./g, ':').toUpperCase();
            let period = clean.includes("PM") ? "PM" : "AM";
            let timePart = clean.replace("AM", "").replace("PM", "").trim();
            let [h, m] = timePart.split(":");
            if (h && m) {
                h = h.padStart(2, '0');
                m = m.padStart(2, '0');
                // Basic range check
                if (parseInt(h) > 0 && parseInt(h) <= 12 && parseInt(m) >= 0 && parseInt(m) < 60) {
                    onChange(`${h}:${m}:00 ${period}`);
                    setOpen(false);
                }
            }
        } catch (e) {
            // failed
        }
    };

    const saveSelector = () => {
        onChange(`${selectedHour}:${selectedMinute}:00 ${selectedPeriod}`);
        setOpen(false);
    };

    return (
        <div className="space-y-2">
            <Label className="text-sm font-medium text-foreground">
                {label} <span className="text-destructive">*</span>
            </Label>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        className={cn(
                            "w-full justify-start text-left font-normal",
                            !value && "text-muted-foreground"
                        )}
                    >
                        <Clock className="mr-2 h-4 w-4" />
                        {value ? value.replace(":00 ", " ") : "Pick a time"}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-4" align="start">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-center p-1 bg-muted rounded-lg">
                            <button
                                type="button"
                                onClick={() => setMode("selector")}
                                className={cn(
                                    "flex-1 text-sm font-medium py-1.5 px-3 rounded-md transition-all",
                                    mode === "selector" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                Selector
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setMode("manual");
                                    // Pre-fill manual input from selection if empty
                                    if (!manualInput && selectedHour) {
                                        setManualInput(`${selectedHour}:${selectedMinute} ${selectedPeriod}`);
                                    }
                                }}
                                className={cn(
                                    "flex-1 text-sm font-medium py-1.5 px-3 rounded-md transition-all",
                                    mode === "manual" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                Manual Entry
                            </button>
                        </div>

                        {mode === "selector" ? (
                            <div className="flex flex-col gap-4">
                                <div className="flex gap-2 h-48">
                                    <ScrollArea className="h-full w-16 border rounded-md">
                                        <div className="p-1 space-y-1">
                                            <p className="text-[10px] text-center text-muted-foreground font-semibold mb-1">HR</p>
                                            {hours.map((h) => (
                                                <div
                                                    key={h}
                                                    onClick={() => setSelectedHour(h)}
                                                    className={cn(
                                                        "cursor-pointer text-center text-sm py-1 rounded hover:bg-accent",
                                                        selectedHour === h && "bg-primary text-primary-foreground hover:bg-primary"
                                                    )}
                                                >
                                                    {h}
                                                </div>
                                            ))}
                                        </div>
                                    </ScrollArea>

                                    <div className="flex items-center text-muted-foreground">:</div>

                                    <ScrollArea className="h-full w-16 border rounded-md">
                                        <div className="p-1 space-y-1">
                                            <p className="text-[10px] text-center text-muted-foreground font-semibold mb-1">MIN</p>
                                            {minutes.map((m) => (
                                                <div
                                                    key={m}
                                                    onClick={() => setSelectedMinute(m)}
                                                    className={cn(
                                                        "cursor-pointer text-center text-sm py-1 rounded hover:bg-accent",
                                                        selectedMinute === m && "bg-primary text-primary-foreground hover:bg-primary"
                                                    )}
                                                >
                                                    {m}
                                                </div>
                                            ))}
                                        </div>
                                    </ScrollArea>

                                    <div className="flex flex-col gap-2 justify-center ml-2">
                                        {periods.map((p) => (
                                            <button
                                                key={p}
                                                type="button"
                                                onClick={() => setSelectedPeriod(p)}
                                                className={cn(
                                                    "w-12 py-2 text-sm font-medium border rounded-md transition-colors",
                                                    selectedPeriod === p
                                                        ? "bg-primary text-primary-foreground border-primary"
                                                        : "bg-background hover:bg-accent"
                                                )}
                                            >
                                                {p}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <Button onClick={saveSelector} className="w-full">
                                    Set Time
                                </Button>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-4 py-4">
                                <div className="space-y-2">
                                    <Label htmlFor="manual-time">Enter Time (HH:MM AM/PM)</Label>
                                    <Input
                                        id="manual-time"
                                        value={manualInput}
                                        onChange={handleManualChange}
                                        placeholder="12:30 PM"
                                        className="text-center text-lg tracking-wider"
                                        autoFocus
                                    />
                                    <p className="text-xs text-muted-foreground text-center">Example: 05:30 PM</p>
                                </div>
                                <Button onClick={saveManual} className="w-full">
                                    Set Manual Time
                                </Button>
                            </div>
                        )}
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}
