<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ResetEmployeeLeaveTypeDays extends Command
{
    protected $signature = 'leave:reset-raw';
    protected $description = 'Reset leaves: EL carry forward (+allocated, max 300), others reset to allocated_day';

    public function handle()
    {
        $this->info('Starting leave reset (simple & correct)...');

        // ---------- STEP 1: सभी leave types, employee_type_id के हिसाब से ----------
        $leaveTypesByEmpType = [];
        $allLeaveTypes = DB::table('leave_types')->get();
        foreach ($allLeaveTypes as $lt) {
            $empType = (int)$lt->employee_type_id;
            if (!isset($leaveTypesByEmpType[$empType])) {
                $leaveTypesByEmpType[$empType] = [];
            }
            $leaveTypesByEmpType[$empType][] = $lt;
        }

        // ---------- STEP 2: सभी employees ----------
        $employees = DB::table('employees')
            ->select('id', 'employee_type_id')
            ->whereNotNull('employee_type_id')
            ->get();

        $updatedCount = 0;

        foreach ($employees as $emp) {
            $empId = $emp->id;
            $empType = (int)$emp->employee_type_id;

            // क्या इस employee type के लिए कोई leave types हैं?
            if (empty($leaveTypesByEmpType[$empType])) {
                $this->warn("Employee {$empId}: कोई leave types नहीं मिली (employee_type_id={$empType})");
                continue;
            }

            // ---------- STEP 3: पुराना डेटा लोड ----------
            $detail = DB::table('employee_leave_type_details')
                ->where('employee_id', $empId)
                ->first();

            $oldDataById = []; // leave_type_id => full entry
            if ($detail && !empty($detail->leave_type_detail)) {
                $unserialized = @unserialize($detail->leave_type_detail);
                if (is_array($unserialized)) {
                    foreach ($unserialized as $entry) {
                        if (isset($entry['leave_type_id'])) {
                            $oldDataById[(int)$entry['leave_type_id']] = $entry;
                        }
                    }
                }
            }

            // ---------- STEP 4: नया ऐरे बनाओ ----------
            $newLeaves = [];
            $changed = false;

            foreach ($leaveTypesByEmpType[$empType] as $master) {
                $typeId = (int)$master->id;
                $short = $master->short_name;
                $allocated = (float)$master->allocated_day;

                // मूल एंट्री (master से)
                $newEntry = [
                    'leave_type_id' => $typeId,
                    'leave_type' => $master->leave_type,
                    'short_name' => $short,
                    'employee_type_id' => $empType,
                    'allocated_day' => $allocated,
                ];

                // क्या यह लीव पहले से मौजूद थी?
                if (isset($oldDataById[$typeId])) {
                    $old = $oldDataById[$typeId];
                    $oldRemaining = isset($old['remaining_allocated_day']) ? (float)$old['remaining_allocated_day'] : $allocated;

                    // सारी एक्स्ट्रा फील्ड्स कॉपी करो (CCL, ML, PL आदि की extra keys)
                    foreach ($old as $key => $val) {
                        if (!in_array($key, [
                            'leave_type_id', 'leave_type', 'short_name',
                            'employee_type_id', 'allocated_day', 'remaining_allocated_day'
                        ])) {
                            $newEntry[$key] = $val;
                        }
                    }

                    // अब remaining_allocated_day का नियम लगाओ
                    if ($short === 'EL') {
                        // EL: carry forward
                        $newRemaining = $oldRemaining + $allocated;
                        if ($newRemaining > 300) {
                            $newRemaining = 300;
                        }
                        $this->line("Emp {$empId} EL: {$oldRemaining} + {$allocated} = {$newRemaining}");
                        $newEntry['remaining_allocated_day'] = $newRemaining;
                        if ($newRemaining != $oldRemaining) {
                            $changed = true;
                        }
                    } else {
                        // अन्य लीव्स: पूरा रीसेट
                        $newEntry['remaining_allocated_day'] = $allocated;
                        if ($oldRemaining != $allocated) {
                            $changed = true;
                            $this->line("Emp {$empId} {$short}: {$oldRemaining} → {$allocated}");
                        }
                    }
                } else {
                    // नई लीव – पहले कभी नहीं थी
                    $newEntry['remaining_allocated_day'] = $allocated;
                    $changed = true;
                    $this->warn("➕ Emp {$empId}: नई लीव जोड़ी गई – {$short}");
                }

                $newLeaves[] = $newEntry;
            }

            // ---------- STEP 5: सेव करो ----------
            if ($changed) {
                $serialized = serialize($newLeaves);
                if ($detail) {
                    DB::table('employee_leave_type_details')
                        ->where('id', $detail->id)
                        ->update(['leave_type_detail' => $serialized]);
                } else {
                    DB::table('employee_leave_type_details')->insert([
                        'employee_id' => $empId,
                        'leave_type_detail' => $serialized,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
                $updatedCount++;
                $this->info("✅ Employee {$empId} अपडेट किया गया");
            } else {
                $this->line("ℹ️ Employee {$empId} – कोई बदलाव नहीं");
            }
        }

        $this->info("🎉 समाप्त। कुल अपडेटेड एम्प्लॉयी: {$updatedCount}");
        return 0;
    }
}