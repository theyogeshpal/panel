<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Attendance;
use App\Models\College;
use App\Models\Employee;
use App\Models\Payslip;
use App\Models\SalaryBasic;
use DataTables;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class SubmitClosedGeneratedSalaryController extends Controller
{
    public function index(Request $request)
    {
        $logged_user = auth()->user();

        // Colleges based on role
        if ($logged_user->role_users_id == 1) {
            $colleges = College::all();
        } elseif ($logged_user->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', $logged_user->college_id))->get();
        } else {
            $colleges = College::all();
        }

        $employees = Employee::with('designation')->get();
        $employeeTypes = DB::table('employee_types')->select('id', 'name')->get();

        // 👇 Default empty collection
        $payslips = collect();
        $grandTotals = [];

        // 👇 Sirf jab search kiya ho tabhi data fetch hoga
        if ($request->isMethod('post')) {
            if ($logged_user->role_users_id == 1) {
                $query = Payslip::with(['employee.designation'])
                    ->where('is_closed', 1)
                    ->where(function ($q) {
                        $q->where('is_submit', '!=', 1)
                            ->orWhereNull('is_submit');
                    });
            } elseif ($logged_user->role_users_id == 3) {
                $query = Payslip::whereHas('employee', function ($q) use ($logged_user) {
                    $q->whereIn('college_id', explode(',', $logged_user->college_id));
                })->with(['employee.designation'])->where('is_closed', 1)
                    ->where(function ($q) {
                        $q->where('is_submit', '!=', 1)
                            ->orWhereNull('is_submit');
                    });
            } else {
                // $query = Payslip::with(['employee.designation']);

                $query = Payslip::whereHas('employee', function ($q) use ($logged_user) {
                    $q->where('employee_id', auth()->user()->id);
                })->with(['employee.designation'])->where('is_closed', 1)
                    ->where(function ($q) {
                        $q->where('is_submit', '!=', 1)
                            ->orWhereNull('is_submit');
                    });
            }

            // Filter month/year
            // if (!empty($request->month_year)) {
            //     $query->where('month_year', $request->month_year);
            // }


            // if (!empty($request->month_year)) {
            //     $query->where('month_year', '>=', $request->month_year);
            // }

            // if (!empty($request->to_month_year)) {
            //     $query->where('month_year', '<=', $request->to_month_year);
            // }

            if (!empty($request->month_year) && !empty($request->to_month_year)) {

                $fromDate = Carbon::parse(str_replace('-', ' ', $request->month_year))
                    ->startOfMonth()
                    ->format('Y-m-d');

                $toDate = Carbon::parse(str_replace('-', ' ', $request->to_month_year))
                    ->endOfMonth()
                    ->format('Y-m-d');

                $query->whereRaw(
                    "STR_TO_DATE(CONCAT('01 ', month_year), '%d %M %Y') BETWEEN ? AND ?",
                    [$fromDate, $toDate]
                );
            } elseif (!empty($request->month_year)) {

                $fromDate = Carbon::parse(str_replace('-', ' ', $request->month_year))
                    ->startOfMonth()
                    ->format('Y-m-d');

                $toDate = Carbon::parse(str_replace('-', ' ', $request->month_year))
                    ->endOfMonth()
                    ->format('Y-m-d');

                $query->whereRaw(
                    "STR_TO_DATE(CONCAT('01 ', month_year), '%d %M %Y') BETWEEN ? AND ?",
                    [$fromDate, $toDate]
                );
            } elseif (!empty($request->to_month_year)) {

                $toDate = Carbon::parse(str_replace('-', ' ', $request->to_month_year))
                    ->endOfMonth()
                    ->format('Y-m-d');

                $query->whereRaw(
                    "STR_TO_DATE(CONCAT('01 ', month_year), '%d %M %Y') <= ?",
                    [$toDate]
                );
            }

            // Filter college
            if (!empty($request->filter_college)) {
                $query->where('college_id', $request->filter_college);
            }

            // Filter employee type
            if (!empty($request->employee_type_id)) {
                $query->where('employee_type_id', $request->employee_type_id);
            }

            // Filter status
            if (!empty($request->status_id)) {
                $query->where('status_id', $request->status_id);
            }

            if (auth()->user()->role_users_id == 2) {
                $query->where('employee_id',  auth()->user()->id);
            }

            $payslips = $query->get();

            // Calculate grand totals
            $grandTotals = $this->calculateGrandTotals($payslips);
        }

        $allowances = DB::table('allowence')->select('name')->get();
        $Special_allowance = DB::table('special_allowence')->select('name')->get();
        $recovery = DB::table('recovery')->select('name')->get();
        $deduction_value = DB::table('deduction')->select('name')->get();
        $special_deduction = DB::table('special_deduction')->select('name')->get();
        $college_donation = DB::table('college_donation')->select('college_tittle')->get();
        $special_donation = DB::table('donation')->select('name')->get();

        return view('salary.pay_list.submit_closed_generated_salary', compact(
            'colleges',
            'employees',
            'employeeTypes',
            'payslips',
            'grandTotals',
            'allowances',
            'Special_allowance',
            'recovery',
            'deduction_value',
            'special_deduction',
            'college_donation',
            'special_donation'
        ));
    }

    private function calculateGrandTotals($payslips)
    {
        $grandTotals = [
            'basic_salary' => 0,
            'da' => 0,
            'nps14_allowance' => 0,
            'gross_value' => 0,
            'gpf' => 0,
            'nps10' => 0,
            'nps14_deduction' => 0,
            'hr' => 0,
            'elct' => 0,
            'wc' => 0,
            'deductions_amount' => 0,
            'net_salary' => 0
        ];

        // Initialize dynamic columns
        $recovery = DB::table('recovery')->select('name')->get();
        $allowances = DB::table('allowence')->select('name')->where('name', '!=', 'DA')->get();
        $Special_allowance = DB::table('special_allowence')->select('name')->get();
        $deduction_value = DB::table('deduction')->select('name')->get();
        $special_deduction = DB::table('special_deduction')->select('name')->get();
        $college_donation = DB::table('college_donation')->select('college_tittle')->get();
        $special_donation = DB::table('donation')->select('name')->get();

        foreach ($recovery as $item) {
            $grandTotals['recovery_' . $item->name] = 0;
        }

        foreach ($allowances as $item) {
            $grandTotals['allowance_' . $item->name] = 0;
        }

        foreach ($Special_allowance as $item) {
            $grandTotals['special_allowance_' . $item->name] = 0;
        }

        foreach ($deduction_value as $item) {
            $grandTotals['deduction_' . $item->name] = 0;
        }

        foreach ($special_deduction as $item) {
            $grandTotals['special_deduction_' . $item->name] = 0;
        }

        foreach ($college_donation as $item) {
            $grandTotals['college_donation_' . $item->college_tittle] = 0;
        }

        foreach ($special_donation as $item) {
            $grandTotals['special_donation_' . $item->name] = 0;
        }

        // Calculate totals
        foreach ($payslips as $item) {
            $grandTotals['basic_salary'] += floatval($item->basic_salary);

            // DA calculation
            $da = 0;
            $da_amount = 0;
            $allowances_array = json_decode($item->allowances, true) ?? [];
            foreach ($allowances_array as $allowance) {
                if (($allowance['allowance_title'] ?? '') === 'DA') {
                    $da = $allowance['allowance_amount'] ?? 0;
                    break;
                }
            }
            $da_amount = round($item->basic_salary * ($da / 100));
            $grandTotals['da'] += $da_amount;

            // Recovery
            $recovery_array = json_decode($item->recovery, true) ?? [];
            foreach ($recovery as $index => $recoveryItem) {
                $grandTotals['recovery_' . $recoveryItem->name] += floatval($recovery_array[$index]['recovery_amount'] ?? 0);
            }

            // Allowances (excluding DA)
            $allowances_map = collect($allowances_array)->mapWithKeys(function ($a) {
                return [$a['allowance_title'] => $a['allowance_amount'] ?? 0];
            });
            foreach ($allowances as $a) {
                if ($a->name !== 'DA') {
                    $grandTotals['allowance_' . $a->name] += floatval($allowances_map[$a->name] ?? 0);
                }
            }

            // Special Allowances
            $specialAllowances = json_decode($item->special_allowence, true) ?? [];
            foreach ($Special_allowance as $index => $s) {
                $grandTotals['special_allowance_' . $s->name] += floatval($specialAllowances[$index]['special_allowence_amount'] ?? 0);
            }

            $grandTotals['nps14_allowance'] += floatval($item->nps14);
            $grandTotals['gross_value'] += floatval($item->gross_value);

            // Deductions
            $deductions_array = json_decode($item->deductions, true) ?? [];
            foreach ($deduction_value as $index => $d) {
                $grandTotals['deduction_' . $d->name] += floatval($deductions_array[$index]['deduction_amount'] ?? 0);
            }

            // Special Deductions
            $specialDeductions = json_decode($item->special_deduction, true) ?? [];
            foreach ($special_deduction as $index => $sd) {
                $grandTotals['special_deduction_' . $sd->name] += floatval($specialDeductions[$index]['special_salary_deduction_amount'] ?? 0);
            }

            // College Donations
            $Collegedonation = json_decode($item->total_college_donation, true) ?? [];
            foreach ($college_donation as $index => $cd) {
                $grandTotals['college_donation_' . $cd->college_tittle] += floatval($Collegedonation[$index]['college_donation_amount'] ?? 0);
            }

            // Special Donations
            $special_donation_array = json_decode($item->special_donation, true) ?? [];
            foreach ($special_donation as $index => $sd) {
                $grandTotals['special_donation_' . $sd->name] += floatval($special_donation_array[$index]['donation_amount'] ?? 0);
            }

            $grandTotals['gpf'] += floatval($item->gpf);
            $grandTotals['nps10'] += floatval($item->nps10);
            $grandTotals['nps14_deduction'] += floatval($item->nps14);
            $grandTotals['hr'] += floatval($item->hr);
            $grandTotals['elct'] += floatval($item->elct);
            $grandTotals['wc'] += floatval($item->wc);
            $grandTotals['deductions_amount'] += floatval($item->deductions_amount ?? 0);
            $grandTotals['net_salary'] += floatval($item->net_salary ?? 0);
        }

        return $grandTotals;
    }


    public function store(Request $request)
    {
        $ids = $request->payslip_ids;

        // dd($ids);
        if (!$ids) {
            return back()->with('error', 'No payslip selected');
        }

        // Example: mark as submitted
        DB::table('payslips')
            ->whereIn('id', $ids)
            ->update(['is_submit' => 1]);

        $this->total_monthly_salary_collection_store($ids);

        return back()->with('success', 'Selected payslips submitted successfully');
    }



    public function total_monthly_salary_collection_store($ids)
    {
        // Selected ids se affected groups nikalo
        $groups = DB::table('payslips')
            ->select('college_id','employee_type_id','status_id','month_year')
            ->whereIn('id', $ids)
            ->groupBy('college_id','employee_type_id','status_id','month_year')
            ->get();

        foreach ($groups as $group) {

            // Is combination ke sabhi submitted payslips ka fresh total nikalo
            $summary = DB::table('payslips')
                ->where('college_id', $group->college_id)
                ->where('employee_type_id', $group->employee_type_id)
                ->where('status_id', $group->status_id)
                ->where('month_year', $group->month_year)
                ->where('is_submit', 1)
                ->selectRaw("COUNT(*) as total_employees,COALESCE(SUM(net_salary),0) as total_amount")
                ->first();

            // Purana collection delete karo
            DB::table('payslip_monthly_collections')
                ->where('college_id', $group->college_id)
                ->where('employee_type_id', $group->employee_type_id)
                ->where('status_id', $group->status_id)
                ->where('month_year', $group->month_year)
                ->delete();

            // Fresh collection insert karo
            DB::table('payslip_monthly_collections')->insert([
                'college_id'       => $group->college_id,
                'employee_type_id' => $group->employee_type_id,
                'status_id'        => $group->status_id,
                'month_year'       => $group->month_year,
                'total_employees'  => $summary->total_employees ?? 0,
                'total_amount'     => $summary->total_amount ?? 0,
                'created_at'       => now(),
                'updated_at'       => now(),
            ]);
        }
    }
}
