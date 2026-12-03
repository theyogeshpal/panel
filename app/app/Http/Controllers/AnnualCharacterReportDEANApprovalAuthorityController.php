<?php


namespace App\Http\Controllers;

use App\Models\AnnualCharacterReportDEANApprovalAuthority;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AnnualCharacterReportDEANApprovalAuthorityController extends Controller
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
        $records = DB::table('annual_character_report_dean_approval_authority')->get();

        foreach ($records as $item) {

            // ================= DEAN =================
            $deanCollegeIds = explode(',', $item->dean_college_id ?? '');
            $item->dean_college_name = collect($deanCollegeIds)
                ->map(fn($id) => $colleges[$id]->name ?? null)
                ->filter()
                ->implode(', ');

            $emp2 = $employees[$item->dean_employee_id] ?? null;
            $item->dean_employee_name = $emp2
                ? ($emp2->prefix_name . ' ' . $emp2->first_name . ' ' . $emp2->last_name)
                : null;

        }

        return view('annual-character-report-authority.dean.index', compact('colleges', 'records','employees'));
    }
    public function store(Request $request)
    {
        $request->validate([

            'dean_college_id' => 'required',
            'dean_employee_id' => 'required',
        ]);

        $colleges = $request->dean_college_id ?? [];
        $duplicateColleges = [];

        foreach ($colleges as $collegeId) {

            $exists = AnnualCharacterReportDEANApprovalAuthority::whereRaw(
                "FIND_IN_SET(?, dean_college_id)",
                [$collegeId]
            )->exists();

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
            return back()->with('error','DEAN already assigned for college(s): ' . implode(', ', $duplicateColleges)
            );
        }

        AnnualCharacterReportDEANApprovalAuthority::create([
            'dean_college_id' => implode(',', $request->dean_college_id),
            'dean_employee_id' => $request->dean_employee_id,
        ]);

        return redirect()->route('annual.character.report.authority.dean.index')->with('success', 'Data Added successfully!');
    }


    // Show the form to edit an existing Type
    public function edit($id)
    {
        $employees = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name as prefix_name'
            )
            ->get();

        $colleges = DB::table('colleges')->get();
        $data = AnnualCharacterReportDEANApprovalAuthority::findOrFail($id);
        return view('annual-character-report-authority.dean.edit', compact('data','colleges','employees'));
    }

    // Update the specified Type
    public function update(Request $request, $id)
    {
        $request->validate([
            'dean_college_id' => 'required',
            'dean_employee_id' => 'required',
        ]);
        

        $colleges = $request->dean_college_id ?? [];

        $duplicateColleges = [];

        foreach ($colleges as $collegeId) {

            $exists = AnnualCharacterReportDEANApprovalAuthority::whereRaw("FIND_IN_SET(?, dean_college_id)",[$collegeId])
            ->where('id', '!=', $id)
            ->exists();

            if ($exists) {
                $collegeName = DB::table('colleges')
                    ->where('id', $collegeId)
                    ->value('name');

                $duplicateColleges[] = $collegeName;
            }
        }

        if (!empty($duplicateColleges)) {
            return back()->with('error', 'DEAN already assigned for college(s): ' . implode(', ', $duplicateColleges));
        }

        $data = AnnualCharacterReportDEANApprovalAuthority::findOrFail($id);
        $data->update([
            'dean_college_id' => implode(',', $request->dean_college_id),
            'dean_employee_id' => $request->dean_employee_id,
        ]);

        return redirect()->route('annual.character.report.authority.dean.index')->with('success', 'Data updated successfully!');
    }

    // Delete the specified Type
    public function destroy($id)
    {
        $data = AnnualCharacterReportDEANApprovalAuthority::findOrFail($id);
        $data->delete();

        return redirect()->route('annual.character.report.authority.dean.index')->with('success', 'Data deleted successfully!');
    }

}
