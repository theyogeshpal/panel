<?php


namespace App\Http\Controllers;

use App\Models\LeaveVCApprovalAuthority;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class LeaveVCApprovalAuthorityController extends Controller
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
        $records = DB::table('leave_vc_approval_authority')->get();

        foreach ($records as $item) {

            // ================= VC =================
            $vcCollegeIds = explode(',', $item->vc_college_id ?? '');
            $item->vc_college_name = collect($vcCollegeIds)
                ->map(fn($id) => $colleges[$id]->name ?? null)
                ->filter()
                ->implode(', ');

            $emp3 = $employees[$item->vc_employee_id] ?? null;
            $item->vc_employee_name = $emp3
                ? ($emp3->prefix_name . ' ' . $emp3->first_name . ' ' . $emp3->last_name)
                : null;
        }

        return view('organization.leave_approval_authority.vc.index', compact('colleges', 'records'));
    }
    public function store(Request $request)
    {
        $request->validate([
            'vc_college_id' => 'required',
            'vc_employee_id' => 'required',
        ]);

        // dd($request->all());
        $colleges = $request->vc_college_id ?? [];
        $duplicateColleges = [];

        foreach ($colleges as $collegeId) {

            $exists = LeaveVCApprovalAuthority::whereRaw("FIND_IN_SET(?, vc_college_id)",[$collegeId])->exists();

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
            return back()->with('error','VC already assigned for college(s): ' . implode(', ', $duplicateColleges)
            );
        }


        LeaveVCApprovalAuthority::create([
            'vc_college_id' => implode(',', $request->vc_college_id),
            'vc_employee_id' => $request->vc_employee_id,
        ]);

        return redirect()->route('authority.leave_approval_authority.vc.index')->with('success', 'Data Added successfully!');
    }


    // Show the form to edit an existing Type
    public function edit($id)
    {
        $colleges = DB::table('colleges')->get();
        $data = LeaveVCApprovalAuthority::findOrFail($id);

        return view('organization.leave_approval_authority.vc.edit', compact('data','colleges'));
    }

    // Update the specified Type
    public function update(Request $request, $id)
    {
        $request->validate([
            'vc_college_id' => 'required',
            'vc_employee_id' => 'required',
        ]);
        

        $colleges = $request->vc_college_id ?? [];
        $duplicateColleges = [];

        foreach ($colleges as $collegeId) {

            $exists = LeaveVCApprovalAuthority::whereRaw("FIND_IN_SET(?, vc_college_id)",[$collegeId])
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
            return back()->with('error','VC already assigned for college(s): ' . implode(', ', $duplicateColleges)
            );
        }

        $data = LeaveVCApprovalAuthority::findOrFail($id);
        $data->update([
            'vc_college_id' => implode(',', $request->vc_college_id),
            'vc_employee_id' => $request->vc_employee_id,
        ]);

        return redirect()->route('authority.leave_approval_authority.vc.index')->with('success', 'Data updated successfully!');
    }

    // Delete the specified Type
    public function destroy($id)
    {
        $data = LeaveVCApprovalAuthority::findOrFail($id);
        $data->delete();

        return redirect()->route('authority.leave_approval_authority.vc.index')->with('success', 'Data deleted successfully!');
    }

}
