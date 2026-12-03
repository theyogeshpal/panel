<?php


namespace App\Http\Controllers;

use App\Models\LeaveRegistrarApprovalAuthority;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LeaveRegistrarApprovalAuthorityController extends Controller
{
    public function index()
    {
        // Colleges
        $colleges = DB::table('colleges')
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
        $records = DB::table('leave_registrar_approval_authority')->get();

        foreach ($records as $item) {

            // ================= registrar =================
            $registrarCollegeIds = explode(',', $item->registrar_college_id ?? '');
            $item->registrar_college_name = collect($registrarCollegeIds)
                ->map(fn($id) => $colleges[$id]->name ?? null)
                ->filter()
                ->implode(', ');

            $emp3 = $employees[$item->registrar_employee_id] ?? null;
            $item->registrar_employee_name = $emp3
                ? ($emp3->prefix_name . ' ' . $emp3->first_name . ' ' . $emp3->last_name)
                : null;
        }

        return view('organization.leave_approval_authority.registrar.index', compact('colleges', 'records'));
    }
    public function store(Request $request)
    {
        $request->validate([
            'registrar_college_id' => 'required',
            'registrar_employee_id' => 'required',
        ]);

        // dd($request->all());
        $colleges = $request->registrar_college_id ?? [];
        $duplicateColleges = [];

        foreach ($colleges as $collegeId) {

            $exists = LeaveRegistrarApprovalAuthority::whereRaw("FIND_IN_SET(?, registrar_college_id)",[$collegeId])->exists();

            if ($exists) {

                // College name fetch
                $collegeName = DB::table('colleges')
                    ->where('id', $collegeId)
                    ->value('name');

                $duplicateColleges[] = $collegeName;
            }
        }

        // ✅ Loop ke baad check karo
        if (!empty($duplicateColleges)) {
            return back()->with('error','Registrar already assigned for college(s): ' . implode(', ', $duplicateColleges)
            );
        }
        LeaveRegistrarApprovalAuthority::create([
            'registrar_college_id' => implode(',', $request->registrar_college_id),
            'registrar_employee_id' => $request->registrar_employee_id,
        ]);

        return redirect()->route('authority.leave_approval_authority.registrar.index')->with('success', 'Data Added successfully!');
    }


    // Show the form to edit an existing Type
    public function edit($id)
    {
        $colleges = DB::table('colleges')->get();
        $data = LeaveRegistrarApprovalAuthority::findOrFail($id);
        return view('organization.leave_approval_authority.registrar.edit', compact('data','colleges'));
    }

    // Update the specified Type
    public function update(Request $request, $id)
    {
        $request->validate([
            'registrar_college_id' => 'required',
            'registrar_employee_id' => 'required',
        ]);
        

        $colleges = $request->registrar_college_id ?? [];
        $duplicateColleges = [];

        foreach ($colleges as $collegeId) {

            $exists = LeaveRegistrarApprovalAuthority::whereRaw("FIND_IN_SET(?, registrar_college_id)",[$collegeId])
            ->where('id', '!=', $id)
            ->exists();

            if ($exists) {

                // College name fetch
                $collegeName = DB::table('colleges')
                    ->where('id', $collegeId)
                    ->value('name');

                $duplicateColleges[] = $collegeName;
            }
        }

        // ✅ Loop ke baad check karo
        if (!empty($duplicateColleges)) {
            return back()->with('error','Registrar already assigned for college(s): ' . implode(', ', $duplicateColleges)
            );
        }

        $data = LeaveRegistrarApprovalAuthority::findOrFail($id);
        $data->update([
            'registrar_college_id' => implode(',', $request->registrar_college_id),
            'registrar_employee_id' => $request->registrar_employee_id,
        ]);

        return redirect()->route('authority.leave_approval_authority.registrar.index')->with('success', 'Data updated successfully!');
    }

    // Delete the specified Type
    public function destroy($id)
    {
        $data = LeaveRegistrarApprovalAuthority::findOrFail($id);
        $data->delete();

        return redirect()->route('authority.leave_approval_authority.registrar.index')->with('success', 'Data deleted successfully!');
    }

}
