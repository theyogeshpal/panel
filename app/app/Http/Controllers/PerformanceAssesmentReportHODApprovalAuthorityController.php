<?php


namespace App\Http\Controllers;

use App\Models\PerformanceAssesmentReportHODApprovalAuthority;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PerformanceAssesmentReportHODApprovalAuthorityController extends Controller
{
    public function index()
    {
        // Colleges
        $colleges = DB::table('colleges')
            ->get()
            ->keyBy('id');

        // Departments
        $departments = DB::table('departments')
            ->get()
            ->keyBy('id');

        // Employees (WITH FULL NAME)
        $employees = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name'
            )
            ->get()
            ->keyBy('id');

        // Main Data
        $records = DB::table('performance_assesment_report_hod_approval_authority')->get();

        foreach ($records as $item) {

            // ================= HOD =================
            $item->hod_college_name =
                $colleges[$item->hod_college_id]->name ?? null;

            // ✅ FIX: department_name use karo
            $deptIds = explode(',', $item->hod_department_id ?? '');
            $item->hod_department_name = collect($deptIds)
                ->map(function ($id) use ($departments) {
                    return $departments[$id]->department_name ?? null;
                })
                ->filter()
                ->implode(', ');

            // ✅ FIX: full employee name
            $emp1 = $employees[$item->hod_employee_id] ?? null;
            $item->hod_employee_name = $emp1
                ? ($emp1->prefix_name . ' ' . $emp1->first_name . ' ' . $emp1->last_name)
                : null;
        }

        return view('performance-assesment-report-authority.hod.index', compact('colleges', 'records'));
    }
    public function store(Request $request)
    {
        $request->validate([
            'hod_college_id' => 'required',
            'hod_department_id' => 'required',
            'hod_employee_id' => 'required',
        ]);

        // dd($request->all());
        $departments = $request->hod_department_id ?? [];
        $duplicateDepartments = [];

        foreach ($departments as $deptId) {

            $exists = PerformanceAssesmentReportHODApprovalAuthority::where('hod_college_id', $request->hod_college_id)
                ->whereRaw("FIND_IN_SET(?, hod_department_id)", [$deptId])
                ->exists();

            if ($exists) {

                // ✅ Department name fetch karo
                $deptName = DB::table('departments')
                    ->where('id', $deptId)
                    ->value('department_name');

                $duplicateDepartments[] = $deptName;
            }
        }

        if (!empty($duplicateDepartments)) {
            return back()->with('error','HOD already assigned for department(s): ' . implode(', ', $duplicateDepartments));
        }

        PerformanceAssesmentReportHODApprovalAuthority::create([
            'hod_college_id' => $request->hod_college_id,
            'hod_department_id' => implode(',', $request->hod_department_id),
            'hod_employee_id' => $request->hod_employee_id,
        ]);

        return redirect()->route('performance.assesment.report.authority.hod.index')->with('success', 'Data Added successfully!');
    }


    // Show the form to edit an existing Type
    public function edit($id)
    {
        $colleges = DB::table('colleges')->get();
        $data = PerformanceAssesmentReportHODApprovalAuthority::findOrFail($id);
        return view('performance-assesment-report-authority.hod.edit', compact('data','colleges'));
    }

    // Update the specified Type
    public function update(Request $request, $id)
    {
        $request->validate([
            'hod_college_id' => 'required',
            'hod_department_id' => 'required',
            'hod_employee_id' => 'required',
        ]);
        

        $departments = $request->hod_department_id ?? [];
        $duplicateDepartments = [];

        foreach ($departments as $deptId) {

            $exists = PerformanceAssesmentReportHODApprovalAuthority::where('hod_college_id', $request->hod_college_id)
                ->whereRaw("FIND_IN_SET(?, hod_department_id)", [$deptId])
                ->where('id', '!=', $id)
                ->exists();

            if ($exists) {

                // ✅ Department name fetch karo
                $deptName = DB::table('departments')
                    ->where('id', $deptId)
                    ->value('department_name');

                $duplicateDepartments[] = $deptName;
            }
        }

        if (!empty($duplicateDepartments)) {
            return back()->with('error','HOD already assigned for department(s): ' . implode(', ', $duplicateDepartments));
        }

        $data = PerformanceAssesmentReportHODApprovalAuthority::findOrFail($id);
        $data->update([
            'hod_college_id' => $request->hod_college_id,
            'hod_department_id' => implode(',', $request->hod_department_id),
            'hod_employee_id' => $request->hod_employee_id,
        ]);

        return redirect()->route('performance.assesment.report.authority.hod.index')->with('success', 'Data updated successfully!');
    }

    // Delete the specified Type
    public function destroy($id)
    {
        $data = PerformanceAssesmentReportHODApprovalAuthority::findOrFail($id);
        $data->delete();

        return redirect()->route('performance.assesment.report.authority.hod.index')->with('success', 'Data deleted successfully!');
    }


}
