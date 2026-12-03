<?php


namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Employee;
use App\Models\SalaryAllowance;
use App\Models\SalaryBasic;
use App\Models\Gradepayvalue;
use App\Models\EmployeePensionGPF;
use DataTables;
use Illuminate\Support\Facades\DB;

class SalaryGpfContributionController extends Controller
{
    public function index(Request $request, Employee $employee)
    {
        $logged_user = auth()->user();

        if (auth()->user()->can('view-details-employee') || auth()->user()->role_users_id == 3) {

            $basicSalary = SalaryBasic::where('employee_id', $employee->id)->value('gradepayvalue_id');
            $gradePayValueName = Gradepayvalue::where('id', $basicSalary)->value('gradepayvalue_name');

            $Salaryallowance = SalaryAllowance::where('employee_id', $employee->id)
                ->where('allowance_title', 'DA')
                ->first(['allowance_title', 'allowance_amount']);
            $allowance_amount = $Salaryallowance->allowance_amount ?? 0;

            $totalAmountDA = ($gradePayValueName * $allowance_amount) / 100;

            $mini_contribution = ($gradePayValueName + $totalAmountDA) * 0.1;
            $max_contribution = ($gradePayValueName + $totalAmountDA) * 0.8;

            // session()->put('totalAmountDA1', $totalAmountDA);
            // session()->put('mini_contribution1', $mini_contribution);
            // session()->put('max_contribution1', $max_contribution);
            // session()->put('gradePayValueName1', $gradePayValueName);
            // session()->put('employee1', $employee);
            session()->put('employee_data_' . $employee->id, [
                'gradePayValueName' => $gradePayValueName,
                'totalAmountDA' => $totalAmountDA,
                'mini_contribution' => $mini_contribution,
                'max_contribution' => $max_contribution,
            ]);

            // dd(session()->get('employee_data_' . $employee->id));

            if ($request->ajax()) {
                $data = EmployeePensionGPF::where('employee_id', $employee->id)->get();

                return DataTables::of($data)
                    ->addColumn('action', function ($row) {
                        $btn = '<button type="button" id="' . $row->id . '" class="gpf_edit btn btn-sm btn-primary">Edit</button>';
                        $btn .= ' <button type="button" id="' . $row->id . '" class="gpf_delete btn btn-sm btn-danger">Delete</button>';
                        return $btn;
                    })
                    ->addColumn('status', function ($row) {
                        return $row->status == 'Active'
                            ? '<span class="badge bg-success p-2">Active</span>'
                            : '<span class="badge bg-secondary p-2">Inactive</span>';
                    })
                    ->rawColumns(['status'])
                    ->make(true);
            }
            // return view('employee.salary.gpf_contribution.index', compact(
            //     'employee',
            //     'totalAmountDA',
            //     'mini_contribution',
            //     'max_contribution',
            //     'gradePayValueName'
            // ));
        }

        return abort(403, 'Unauthorized');
    }


    public function store(Request $request, Employee $employee)
    {
        $acc_no_gpf = EmployeePensionGPF::where('employee_id', $employee->id)->value('acc_no_gpf');
        $existingRecord = EmployeePensionGPF::where('employee_id', $employee->id)
            ->orderBy('id', 'desc')
            ->first();
        $acc_no_gpf = null;

        if ($existingRecord) {
            $acc_no_gpf = $existingRecord->acc_no_gpf;
        }

        if (!$acc_no_gpf) {
            $acc_no_gpf = $employee->acc_no_gpf ?? null;
        }

        if ($existingRecord) {
            $opening_balance = $existingRecord->opening_balance;
        }

        if (!$opening_balance) {
            $opening_balance = $employee->opening_balance ?? null;
        }

        if (empty($acc_no_gpf)) {
            return back()->with('error', 'Please fill the GPF Account Number first.');
        }

        if ($existingRecord) {
            if (empty($existingRecord->Employee_contribution)) {
                $existingRecord->update([
                    'select_date_gpf' => $request->month_year,
                    'Employee_contribution' => $request->gpf_amount,
                    'status' => 'Active',
                ]);
            } else {
                $existingRecord->update(['status' => 'Inactive']);

                EmployeePensionGPF::create([
                    'employee_id' => $employee->id,
                    'select_date_gpf' => $request->month_year,
                    'opening_balance' => $request->gpf_amount,
                    'acc_no_gpf' => $acc_no_gpf,
                    'opening_balance' => $opening_balance,
                    'status' => 'Active',
                ]);
            }
        } else {
            EmployeePensionGPF::create([
                'employee_id' => $employee->id,
                'select_date_gpf' => $request->month_year,
                'Employee_contribution' => $request->gpf_amount,
                'acc_no_gpf' => $acc_no_gpf,
                'opening_balance' => $opening_balance,
                'status' => 'Active',
            ]);
        }

        return response()->json(['success' => 'GPF Contribution Added Successfully.']);
    }
}
