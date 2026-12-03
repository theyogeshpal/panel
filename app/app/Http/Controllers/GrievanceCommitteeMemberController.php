<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GrievanceCommitteeMemberController extends Controller
{
     /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $colleges =  DB::table('colleges')->get();

        $data = DB::table('grievance_committee_members')
            ->join('colleges', 'grievance_committee_members.college_id', '=', 'colleges.id')
            ->join('departments', 'grievance_committee_members.department_id', '=', 'departments.id')
            ->join('employees', 'grievance_committee_members.employee_id', '=', 'employees.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('grievance_categories', 'grievance_committee_members.grievance_category_id', '=', 'grievance_categories.id')
            ->select(
                'grievance_committee_members.*',
                'colleges.name as college_name',
                'departments.department_name',
                DB::raw("CONCAT(name_prefixes.prefix_name, ' ', employees.first_name, ' ', employees.last_name) as employee_full_name"),
                'designations.designation_name',
                'grievance_categories.name as grievance_category_name',
            )
            ->orderBy('grievance_committee_members.id')
            ->get()
            ->groupBy('grievance_category_name');

            $grievance_categories = DB::table('grievance_categories')->orderBy('name')->get();


        return view('organization.grievance-committee-member.index', compact('data', 'colleges', 'grievance_categories'));
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'college_id'        => 'required',
            'employee_id'       => 'required',
            'department_id'     => 'required',
            'designation_id'    => 'required',
            'member_type'       => 'required',
            'grievance_category_id' => 'required',

        ]);


        $data = [
            'college_id'      => $request->college_id,
            'employee_id'     => $request->employee_id,
            'department_id'   => $request->department_id,
            'designation_id'  => $request->designation_id,
            'member_type'     => $request->member_type,
            'grievance_category_id'     => $request->grievance_category_id,

            'created_at'      => now(),
            'updated_at'      => now(),
        ];

        DB::table('grievance_committee_members')->insert($data);

        return redirect()->route('grievance-committee-members.index')->with('success', 'Grievance Committee Member added successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        $colleges =  DB::table('colleges')->get();
        $grievance_categories = DB::table('grievance_categories')->orderBy('name')->get();
        $data = DB::table('grievance_committee_members')->where('id', $id)->first();


        return view('organization.grievance-committee-member.edit', compact('data', 'colleges', 'grievance_categories'));

    }
    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $request->validate([
            'college_id'        => 'required',
            'employee_id'       => 'required',
            'department_id'     => 'required',
            'designation_id'    => 'required',
            'member_type'       => 'required',
            'grievance_category_id'       => 'required',

        ]);




        DB::table('grievance_committee_members')->where('id', $id)->update([
            'college_id'      => $request->college_id,
            'employee_id'     => $request->employee_id,
            'department_id'   => $request->department_id,
            'designation_id'  => $request->designation_id,
            'member_type'     => $request->member_type,
            'grievance_category_id'     => $request->grievance_category_id,
            'updated_at'      => now(),
        ]);


        return redirect()->route('grievance-committee-members.index')->with('success', 'Grievance Committee Member updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        DB::beginTransaction();
        try {
            $committee_members = DB::table('grievance_committee_members')->where('id', $id)->first();
            if (!$committee_members) {
                return redirect()->route('grievance-committee-members.index')->with('error', 'Record not found.');
            }
            DB::table('grievance_committee_members')->where('id', $id)->delete();


            DB::commit();
            return redirect()->route('grievance-committee-members.index')->with('success', 'Grievance Committee Member deleted successfully.');
        } catch (\Throwable $e) {
            DB::rollBack();
            return redirect()->route('grievance-committee-members.index')->with('error', 'Failed to delete Grievance Committee Member.');
        }
    }



    public function collegeEmployees(int $collegeId)
    {
        return Employee::select(
            'employees.id',
            DB::raw("CONCAT_WS(' ', name_prefixes.prefix_name, employees.first_name, employees.last_name) AS full_names")
        )
            ->leftJoin('name_prefixes', 'name_prefixes.id', 'employees.prefix_id')
            ->where('employees.college_id', $collegeId)
            ->orderBy('full_names')
            ->get();
    }

    //
    public function employeeInfo(Employee $employee)
    {
        return response()->json([
            'department_id'    => $employee->department_id,
            'department_name'  => optional($employee->department)->department_name,
            'designation_id'   => $employee->designation_id,
            'designation_name' => optional($employee->designation)->designation_name,
        ]);
    }
}
