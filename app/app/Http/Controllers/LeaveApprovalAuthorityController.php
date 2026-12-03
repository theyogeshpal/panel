<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\DB;

class LeaveApprovalAuthorityController extends Controller
{
    public function index()
    {
        $hod_count = DB::table('leave_hod_approval_authority')->count();
        $dean_count = DB::table('leave_dean_approval_authority')->count();
        $registrar_count = DB::table('leave_registrar_approval_authority')->count();
        $cpo_count = DB::table('leave_cpo_approval_authority')->count();
        $vc_count = DB::table('leave_vc_approval_authority')->count();

        return view('organization.leave_approval_authority.index', compact('hod_count','dean_count','registrar_count','cpo_count','vc_count'));
    }

         // 🔹 HOD → Departments
    public function getDepartments($college_id)
    {
        $departments = DB::table('departments')
            ->where('college_id', $college_id)
            ->get();

        return response()->json($departments);
    }


    // 🔹 HOD → Employees by Departments
    public function getEmployeesByDepartment($department_ids)
    {
        $ids = explode(',', $department_ids);


        $employees = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->whereIn('employees.department_id', $ids)
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name as prefix_name'
            )
            ->get();

        return response()->json($employees);
    }


    // 🔹 DEAN & AO → Employees by Colleges
    public function getEmployeesByColleges($college_ids)
    {
        $ids = explode(',', $college_ids);

        $employees = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->whereIn('employees.college_id', $ids)
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name as prefix_name'
            )
            ->get();

        return response()->json($employees);
    }


    public function getEmployeeById($id)
    {
        $employee = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->where('employees.id', $id)
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name as prefix_name'
            )
            ->first();

        if ($employee) {
            return response()->json([
                'id' => $employee->id,
                'prefix_name' => $employee->prefix_name,
                'first_name' => $employee->first_name,
                'last_name' => $employee->last_name
            ]);
        }
        return response()->json(null);
    }
}
