<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ACPMACPController extends Controller
{

    public function index()
    {
        $employee_data = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')
            ->leftJoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')
            ->leftJoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftJoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')

            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'employee_types.name as employee_category',
                'statuses.status_title as nature_of_employment',

                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'gradepays.grade_pay_level',
            )
            ->where('employees.id', auth()->user()->id)
            ->first();

        // dd($employee_data);


        $data = DB::table('employee_acp_macp_details')->where('employee_id', auth()->user()->id)->first();



        return view('acp-macp.index', compact('employee_data', 'data'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'employee_name' => 'required',
            'father_name' => 'required',
            'current_designation' => 'required',
            'dob' => 'required',
            'joining_date' => 'required',
            'current_duty_place' => 'required',
            'first_designation_and_salary' => 'required',
            'current_pay_band_and_salary_level' => 'required',

            'have_you_felt_inclined_to_take_regular_promotion' => 'required',
            'regular_promotion_willingness_date' => 'nullable',
            'date_of_consent_for_regular_promotion' => 'nullable',


            'first_financial_upgradation_pay_scale' => 'nullable',
            'first_financial_upgradation_accept_date' => 'nullable',
            'first_financial_upgradation_pay_in_pay_scale' => 'nullable',



            'second_financial_upgradation_pay_scale' => 'nullable',
            'second_financial_upgradation_accept_date' => 'nullable',
            'second_financial_upgradation_pay_in_pay_scale' => 'nullable',


            'third_financial_upgradation_pay_scale' => 'nullable',
            'third_financial_upgradation_accept_date' => 'nullable',
            'third_financial_upgradation_pay_in_pay_scale' => 'nullable',

        ]);


        if ($request->has('first_check')) {
            $request->validate([
                'first_financial_upgradation_pay_scale' => 'required',
                'first_financial_upgradation_accept_date' => 'required',
                'first_financial_upgradation_pay_in_pay_scale' => 'required',
            ]);
        }

        if ($request->has('second_check')) {
            $request->validate([
                'second_financial_upgradation_pay_scale' => 'required',
                'second_financial_upgradation_accept_date' => 'required',
                'second_financial_upgradation_pay_in_pay_scale' => 'required',
            ]);
        }

        if ($request->has('third_check')) {
            $request->validate([
                'third_financial_upgradation_pay_scale' => 'required',
                'third_financial_upgradation_accept_date' => 'required',
                'third_financial_upgradation_pay_in_pay_scale' => 'required',
            ]);
        }




        DB::table('employee_acp_macp_details')->updateOrInsert(
            ['employee_id' => auth()->user()->id], // condition
            [
                'employee_name' => $request->employee_name,
                'father_name' => $request->father_name,
                'current_designation' => $request->current_designation,
                'dob' => $request->dob,
                'joining_date' => $request->joining_date,
                'current_duty_place' => $request->current_duty_place,
                'first_designation_and_salary' => $request->first_designation_and_salary,
                'current_pay_band_and_salary_level' => $request->current_pay_band_and_salary_level,
                'have_you_felt_inclined_to_take_regular_promotion' => $request->have_you_felt_inclined_to_take_regular_promotion,

                'regular_promotion_willingness_date' =>
                $request->have_you_felt_inclined_to_take_regular_promotion === 'Yes'
                    ? $request->regular_promotion_willingness_date
                    : null,

                'date_of_consent_for_regular_promotion' =>
                $request->have_you_felt_inclined_to_take_regular_promotion === 'No'
                    ? $request->date_of_consent_for_regular_promotion
                    : null,



                'first_financial_upgradation_pay_scale' =>
                $request->has('first_check') ? $request->first_financial_upgradation_pay_scale : null,
                'first_financial_upgradation_accept_date' =>
                $request->has('first_check') ? $request->first_financial_upgradation_accept_date : null,
                'first_financial_upgradation_pay_in_pay_scale' =>
                $request->has('first_check') ? $request->first_financial_upgradation_pay_in_pay_scale : null,


                'second_financial_upgradation_pay_scale' =>
                $request->has('second_check') ? $request->second_financial_upgradation_pay_scale : null,
                'second_financial_upgradation_accept_date' =>
                $request->has('second_check') ? $request->second_financial_upgradation_accept_date : null,
                'second_financial_upgradation_pay_in_pay_scale' =>
                $request->has('second_check') ? $request->second_financial_upgradation_pay_in_pay_scale : null,


                'third_financial_upgradation_pay_scale' =>
                $request->has('third_check') ? $request->third_financial_upgradation_pay_scale : null,
                'third_financial_upgradation_accept_date' =>
                $request->has('third_check') ? $request->third_financial_upgradation_accept_date : null,
                'third_financial_upgradation_pay_in_pay_scale' =>
                $request->has('third_check') ? $request->third_financial_upgradation_pay_in_pay_scale : null,


                'updated_at' => now(),
                'created_at' => now(),
            ]
        );



        return redirect()->route('employee.acp.macp.index')->with('success', 'ACP/MACP added successfully.');
    }
}
