<?php

namespace App\Http\Controllers;

use App\Models\department;
use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GrievanceController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request, $grievance_name)
    {
        // dd($request->all(),$grievance_name);
        $grievance_categories = DB::table('grievance_categories')->orderBy('name')->get();

        $colleges =  DB::table('colleges')->get();

        $grievance_categorie_data = DB::table('grievance_categories')->where('name',$grievance_name)->first();
        $grievance_names =  DB::table('grievance_names')->where('grievance_category_id',$grievance_categorie_data->id)->orderBy('name')->get();

        $grievance = DB::table('grievance')
            ->join('grievance_names', 'grievance.grievance_name_id', '=', 'grievance_names.id')
            ->join('colleges', 'grievance.college_id', '=', 'colleges.id')
            ->join('departments', 'grievance.department_id', '=', 'departments.id')
            ->join('employees', 'grievance.employee_id', '=', 'employees.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'grievance.*',
                'grievance_names.name as grievance_name',
                'colleges.name as college_name',
                'departments.department_name',
                DB::raw("CONCAT(name_prefixes.prefix_name, ' ', employees.first_name, ' ', employees.last_name) as employee_full_name"),
                'designations.designation_name',
                'employees.gender'
            )
            ->where('grievance.user_id', auth()->user()->id)
            ->where('grievance.grievance_category_id', $grievance_categorie_data->id)
            ->get();


        return view('grievance.index', compact('grievance', 'colleges', 'grievance_names','grievance_name'));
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
            'college_id'                                            => 'required',
            'department_id'                                         => 'required',
            'employee_id'                                           => 'required',
            'designation_id'                                        => 'required',
            'gender'                                                => 'required',
            'date_of_grievance'                                     => 'required',
            'grievance_name_id'                                     => 'required',
            'grievance_name_other'                                  => 'nullable',
            'grievance_locality'                                    => 'required',
            'grievance_address'                                     => 'required',
            'details_of_grievance'                                  => 'required',
            'case_pending_any_court'                                => 'required',
            'case_pending_any_court_case_no'                        => 'nullable',
            'case_pending_state_commision_for_women'                => 'required',
            'case_pending_state_commision_for_women_case_no'        => 'nullable',
            'file'                                                  => 'nullable',

        ]);

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path('uploads/grievance_files'), $filename);
        }


        $grievance_categorie_data = DB::table('grievance_categories')->where('name',$request->grievance_category_name)->first();

        $data = [
            'college_id'                                => $request->college_id,
            'department_id'                             => $request->department_id,
            'employee_id'                               => $request->employee_id,
            'designation_id'                            => $request->designation_id,
            'gender'                                    => $request->gender,
            'date_of_grievance'                         => $request->date_of_grievance,
            'grievance_name_id'                         => $request->grievance_name_id,
            'grievance_locality'                        => $request->grievance_locality,
            'grievance_address'                         => $request->grievance_address,
            'details_of_grievance'                      => $request->details_of_grievance,
            'case_pending_any_court'                    => $request->case_pending_any_court,
            'case_pending_state_commision_for_women'    => $request->case_pending_state_commision_for_women,
            'file'                                      => $filename ?? null,
            'user_id'                                   => auth()->id(),
            'grievance_category_id'                     => $grievance_categorie_data->id,
            'created_at'                                => now(),
            'updated_at'                                => now(),
        ];


        if ($request->case_pending_any_court === 'Yes') {
            $data['case_pending_any_court_case_no']     = $request->case_pending_any_court_case_no;
        } else {
            $data['case_pending_any_court_case_no']     = null;
        }

        if ($request->case_pending_state_commision_for_women === 'Yes') {
            $data['case_pending_state_commision_for_women_case_no'] = $request->case_pending_state_commision_for_women_case_no;
        } else {
            $data['case_pending_state_commision_for_women_case_no'] = null;
        }

        if ($request->grievance_name_id == 1) {
            $data['grievance_name_other'] = $request->grievance_name_other;
        } else {
            $data['grievance_name_other'] = null;
        }

        DB::table('grievance')->insert($data);

        return redirect()->route('grievance.index', ['grievance_name' => $request->grievance_category_name])->with('success', $request->grievance_category_name . ' Grievance added successfully.');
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
        $grievance_data = DB::table('grievance')->where('id', $id)->first();
        $grievance_categorie_data = DB::table('grievance_categories')->where('id',$grievance_data->grievance_category_id)->first();
        $grievance_names =  DB::table('grievance_names')->where('grievance_category_id',$grievance_categorie_data->id)->orderBy('name')->get();


        return view('grievance.edit', compact('grievance_data', 'colleges', 'grievance_names','grievance_categorie_data'));
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $request->validate([
            'college_id'                                        => 'required',
            'department_id'                                     => 'required',
            'employee_id'                                       => 'required',
            'designation_id'                                    => 'required',
            'gender'                                            => 'required',
            'date_of_grievance'                                 => 'required',
            'grievance_name_id'                                 => 'required',
            'grievance_name_other'                              => 'nullable',
            'grievance_locality'                                => 'required',
            'grievance_address'                                 => 'required',
            'details_of_grievance'                              => 'required',
            'case_pending_any_court'                            => 'required',
            'case_pending_any_court_case_no'                    => 'nullable',
            'case_pending_state_commision_for_women'            => 'required',
            'case_pending_state_commision_for_women_case_no'    => 'nullable',
            'file'                                              => 'nullable',
        ]);



        // File upload handling with old file deletion
        if ($request->hasFile('file')) {
            $grievance = DB::table('grievance')->where('id', $id)->first();

            if (!empty($grievance->file)) {
                $oldPath = public_path('uploads/grievance_files/' . $grievance->file);
                if (file_exists($oldPath)) {
                    @unlink($oldPath);
                }
            }
            $file = $request->file('file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', $file->getClientOriginalName());
            $file->move(public_path('uploads/grievance_files'), $filename);

            DB::table('grievance')->where('id', $id)->update(['file' => $filename]);
        }


        // Update the grievance record
        $case_court_case_no = null;
        if ($request->case_pending_any_court === 'Yes') {
            $case_court_case_no = $request->case_pending_any_court_case_no;
        }

        $case_women_case_no = null;
        if ($request->case_pending_state_commision_for_women === 'Yes') {
            $case_women_case_no = $request->case_pending_state_commision_for_women_case_no;
        }

        $grievance_name_other = null;
        if ($request->grievance_name_id == 1) {
            $grievance_name_other = $request->grievance_name_other;
        }

        $grievance_categorie_data = DB::table('grievance_categories')->where('name',$request->grievance_category_name)->first();

        DB::table('grievance')->where('id', $id)->update([
            'college_id'                                        => $request->college_id,
            'department_id'                                     => $request->department_id,
            'employee_id'                                       => $request->employee_id,
            'designation_id'                                    => $request->designation_id,
            'gender'                                            => $request->gender,
            'date_of_grievance'                                 => $request->date_of_grievance,
            'grievance_name_id'                                 => $request->grievance_name_id,
            'grievance_name_other'                              => $grievance_name_other,
            'grievance_locality'                                => $request->grievance_locality,
            'grievance_address'                                 => $request->grievance_address,
            'details_of_grievance'                              => $request->details_of_grievance,

            'case_pending_any_court'                            => $request->case_pending_any_court,
            'case_pending_any_court_case_no'                    => $case_court_case_no,

            'case_pending_state_commision_for_women'            => $request->case_pending_state_commision_for_women,
            'case_pending_state_commision_for_women_case_no'    => $case_women_case_no,

            'grievance_category_id'                             => $grievance_categorie_data->id,

            'user_id'                                           => auth()->id(),
            'updated_at'                                        => now(),
        ]);


        return redirect()->route('grievance.index', ['grievance_name' => $grievance_categorie_data->name])->with('success',  $grievance_categorie_data->name . ' Grievance updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        DB::beginTransaction();
        try {
            $grievance = DB::table('grievance')->where('id', $id)->first();

            $grievance_categorie_data = DB::table('grievance_categories')->where('id',$grievance->grievance_category_id)->first();

            if (!$grievance) {
                return redirect()->route('grievance.index')->with('error', 'Record not found.');
            }
            DB::table('grievance')->where('id', $id)->delete();
            if ($grievance->file) {
                $path = public_path('uploads/grievance_files/' . $grievance->file);
                if (file_exists($path)) {
                    @unlink($path);
                }
            }

            DB::commit();
            return redirect()->route('grievance.index', ['grievance_name' => $grievance_categorie_data->name])->with('success', $grievance_categorie_data->name. '  Grievance deleted successfully.');
        } catch (\Throwable $e) {
            DB::rollBack();
            return redirect()->route('grievance.index', ['grievance_name' => $grievance_categorie_data->name])->with('error', 'Failed to delete '. $grievance_categorie_data->name . ' Grievance.');
        }
    }


    public function byCollege($collegeId)
    {
        //    change the column names if your schema differs
        $departments = department::where('college_id', $collegeId)
            ->select('id', 'department_name')
            ->orderBy('department_name')
            ->get();

        return response()->json($departments);
    }

    public function byCollegeDepartment($collegeId, $departmentId)
    {
        $employees = Employee::select('employees.id',
                DB::raw("CONCAT_WS(' ', name_prefixes.prefix_name, employees.first_name, employees.last_name) AS full_names")
            )
            ->leftJoin('name_prefixes', 'name_prefixes.id', 'employees.prefix_id')
            ->where('employees.college_id', $collegeId)
            ->where('employees.department_id', $departmentId)
            ->orderBy('full_names')
            ->get();

        return response()->json($employees);
    }

    public function details($employeeId)
    {
        $employee = Employee::with('designation:id,designation_name')   // eager‑load designation
            ->select('id', 'designation_id', 'gender')
            ->findOrFail($employeeId);

        return response()->json([
            'designation_id'   => $employee->designation_id,
            'designation_name' => $employee->designation->designation_name ?? '',
            'gender'           => $employee->gender,
        ]);
    }

}
