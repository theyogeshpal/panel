<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\department;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProbationController extends Controller
{

    public function index(Request $request){

        if (auth()->user()->role_users_id == 1) {

            $colleges = College::all();
        } else if (auth()->user()->role_users_id == 3) {

            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->get();
        } else {

            $colleges = College::all();
        }


        if(auth()->user()->role_users_id == 2) {
            $employee_id = auth()->user()->id;
        }else{
            $employee_id = $request->filter_employee ?? null;
        }

        if ($employee_id == null) {

            // all empty collections
            $data = collect([]);
        } else {

            $data = DB::table('employees')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
                ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
                ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
                ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
                ->leftjoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
                ->leftjoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
                
                ->select(
                    'employees.*',
                    'designations.designation_name',
                    'name_prefixes.prefix_name',
                    'departments.department_name',
                    'colleges.name as college_name',
                    'employee_address.correspond_address as correspondence_address',
                    'employee_address.temp_address as permanent_address',
                    'category.name as category_name',
                )
                ->where('employees.id', $employee_id)
                ->get();

        }

        return view('probation.index', compact('colleges', 'data'));
    }

    public function view(Request $request, $id)
    {

        $logged_user = auth()->user();


        $employee_data = DB::table('employees')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftjoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftjoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')
            
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'employee_address.correspond_address as correspondence_address',
                'employee_address.temp_address as permanent_address',
                'category.name as category_name',
            )
            ->where('employees.id', $id)
            ->first();

        $salary_basics_data = DB::table('salary_basics')
            ->Join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->Join('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->select(
                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'gradepays.grade_pay_level',
            )
            ->where('salary_basics.employee_id', $employee_data->id)
            ->first();



            if ($employee_data->id == null) {

            // all empty collections
            $PresentPosition = collect([]);
            $disciplines = collect([]);
            $teaching_experience = null;
            $disciplines_data = [];
            $selected_ids = [];
        } else {

            $PresentPosition = DB::table('employees')
                ->join('designations', 'employees.designation_id', '=', 'designations.id')
                ->join('colleges', 'employees.college_id', '=', 'colleges.id')
                ->join('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
                ->join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
                ->join('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
                ->where('employees.id', $employee_data->id)
                ->select(
                    'employees.*',
                    'designations.designation_name',
                    'colleges.name as college_name',
                    'gradepays.grade_pay_level',
                    'gradepays.grade_pay_band',
                    'gradepayvalues.gradepayvalue_name'
                )
                ->get();



            // dd($PresentPosition);

            $disciplines = DB::table('disciplines')->get();

            $data = DB::table('employee_specialization')->where('employee_id', $employee_data->id)->first();

            $selected_ids = $data ? explode(',', $data->discipline_id) : [];

            $disciplines_data = [];

            if ($data) {
                $disciplines_data = DB::table('disciplines')
                    ->whereIn('id', $selected_ids)
                    ->get();
            }

            $teaching_experience = DB::table('employee_teaching_experience')->where('employee_id', $employee_data->id)->first();
        }

        return view('probation.view', compact(
            'employee_data', 
            'salary_basics_data', 
            'PresentPosition', 
            'disciplines_data', 
            'teaching_experience',
            ));
    }

    public function getDepartments($college_id)
    {
        $departments = department::where('college_id', $college_id)->get();
        return response()->json($departments);
    }

    public function getEmployees($department_id)
    {
        $employees = DB::table('employees')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->where('employees.department_id', $department_id)
            ->select(
                'employees.id',
                DB::raw("CONCAT(name_prefixes.prefix_name, ' ', employees.first_name, ' ', employees.last_name) AS employee_name")
            )
            ->get();

        return response()->json($employees);
    }
}
