<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class IncreamentOfferController extends Controller
{
    public function index()
    {
        $employee_data = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->join('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->select(
                'employees.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'gradepays.grade_pay_level'
            )
            ->where('employees.id', auth()->user()->id)
            ->first();

        $year = Carbon::now()->year;

        $data = DB::table('employee_increament_offer_details')
            ->where('employee_id', auth()->user()->id)
            ->where('year', $year)
            ->first();

        // 👉 IMPORTANT FLAG
        $isSubmitted = $data ? true : false;

        return view('increament-offer.index', compact('employee_data', 'data', 'isSubmitted'));
    }

    public function store(Request $request)
    {
        // Current year
        $year = Carbon::now()->year;

        // 🚨 Check if already submitted this year
        $exists = DB::table('employee_increament_offer_details')
            ->where('employee_id', auth()->user()->id)
            ->where('year', $year)
            ->exists();

        if ($exists) {
            return redirect()->back()->with('error', 'Already Submitted on This year' . $year);
        }

        // Validation
        $request->validate([
            'current_level_and_pay_band' => 'nullable',
            'current_level_and_salary' => 'nullable',
            'first_check' => 'required',
            'second_check' => 'required',
        ]);

        // Insert new record for this year
        DB::table('employee_increament_offer_details')->insert([

            'employee_id' => auth()->user()->id,
            'year' => $year,

            'current_level_and_pay_band' => $request->current_level_and_pay_band,
            'current_level_and_salary' => $request->current_level_and_salary,

            'first_check' => $request->first_check,
            'second_check' => $request->second_check,
            'status' => 2,

            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->route('employee.increament.offer.index')->with('success', 'Submitted successfully.');
    }

    public function list()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.employee_id', auth()->user()->id)
            ->get();

        return view('increament-offer.list', compact('data'));
    }

    public function view($id)
    {
        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.id', $id)
            ->first();

            $isSubmitted = $data ? true : false;

        return view('increament-offer.view', compact('data','isSubmitted'));
    }


    // I Approval Start

    public function I_Approval_Pending()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.status', 2)
            ->where('employee_increament_offer_details.I_Approval_status', null)
            ->get();

        return view('increament-offer.I-Approval.index', compact('data'));
    }

    public function I_Approval_edit($id)
    {
        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.id', $id)
            ->first();

            $isSubmitted = $data ? true : false;

        return view('increament-offer.I-Approval.edit', compact('data','isSubmitted'));
    }

    public function I_Approval_update(Request $request, $id)
    {

        // Validation
        $request->validate([
            'I_Approval_status' => 'required',
            'I_Approval_remarks' => 'required',
            'I_Approval_document' => $request->I_Approval_status == 1 ? 'required' : 'nullable',
        ]);


         // File upload handling with old file deletion
        if ($request->hasFile('I_Approval_document')) {
            $employee_increament_offer_details = DB::table('employee_increament_offer_details')->where('id', $id)->first();

            if (!empty($employee_increament_offer_details->file)) {
                $oldPath = public_path('uploads/employee_increament_offer_details_files/' . $employee_increament_offer_details->I_Approval_document);
                if (file_exists($oldPath)) {
                    @unlink($oldPath);
                }
            }
            $file = $request->file('I_Approval_document');
            $filename = time() . '_' . preg_replace('/\s+/', '_', $file->getClientOriginalName());
            $file->move(public_path('uploads/employee_increament_offer_details_files'), $filename);

            DB::table('employee_increament_offer_details')->where('id', $id)->update(['I_Approval_document' => $filename]);
        }

        if($request->I_Approval_status == 1){

            // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'I_Approval_status' => $request->I_Approval_status,
                'I_Approval_remarks' => $request->I_Approval_remarks,
                'I_Approval_date' => now(),
                'I_Approved_by' => auth()->user()->id,
                'updated_at' => now(),
            ]);

        } else {

             // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'I_Approval_status' => $request->I_Approval_status,
                'I_Approval_remarks' => $request->I_Approval_remarks,
                'I_Approval_date' => now(),
                'I_Approved_by' => auth()->user()->id,

                'II_Approval_status' => $request->I_Approval_status,
                'III_Approval_status' => $request->I_Approval_status,
                'IV_Approval_status' => $request->I_Approval_status,
                'V_Approval_status' => $request->I_Approval_status,
                'status' => $request->I_Approval_status,
                'updated_at' => now(),
            ]);
            
        }
        

        return redirect()->route('employee.increament.offer.I_Approval.pending.list')->with('success', 'Submitted successfully.');
    }

    public function I_Approval_approved()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employee_increament_offer_details.status', [1,2])
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->get();

        return view('increament-offer.I-Approval.approved', compact('data'));
    }

    public function I_Approval_rejected()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.status', 0)
            ->get();

        return view('increament-offer.I-Approval.rejected', compact('data'));
    }

    // I Approval End

     // II Approval Start

    public function II_Approval_Pending()
    {

        $collegeIdsRaw = DB::table('college_heads')
            ->where('college_head', auth()->user()->id)
            ->pluck('college_id'); // Example: ['1,2', '3']

        $collegeIds = $collegeIdsRaw
            ->flatMap(function ($ids) {
                return array_map('intval', array_filter(array_map('trim', explode(',', $ids))));
            })
            ->unique()
            ->values()
            ->all();

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employees.college_id', $collegeIds)
            ->where('employee_increament_offer_details.status', 2)
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', null)
            ->get();

        return view('increament-offer.II-Approval.index', compact('data'));
    }

    public function II_Approval_edit($id)
    {
        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.id', $id)
            ->first();

            $isSubmitted = $data ? true : false;

        return view('increament-offer.II-Approval.edit', compact('data','isSubmitted'));
    }

    public function II_Approval_update(Request $request, $id)
    {

        // Validation
        $request->validate([
            'II_Approval_status' => 'required',
            'II_Approval_remarks' => 'required',
            'II_Approval_document' => 'nullable',
        ]);

         // File upload handling with old file deletion
        if ($request->hasFile('II_Approval_document')) {
            $employee_increament_offer_details = DB::table('employee_increament_offer_details')->where('id', $id)->first();

            if (!empty($employee_increament_offer_details->file)) {
                $oldPath = public_path('uploads/employee_increament_offer_details_files/' . $employee_increament_offer_details->II_Approval_document);
                if (file_exists($oldPath)) {
                    @unlink($oldPath);
                }
            }
            $file = $request->file('II_Approval_document');
            $filename = time() . '_' . preg_replace('/\s+/', '_', $file->getClientOriginalName());
            $file->move(public_path('uploads/employee_increament_offer_details_files'), $filename);

            DB::table('employee_increament_offer_details')->where('id', $id)->update(['II_Approval_document' => $filename]);
        }

        
       if($request->II_Approval_status == 1){

            // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'II_Approval_status' => $request->II_Approval_status,
                'II_Approval_remarks' => $request->II_Approval_remarks,
                'II_Approval_date' => now(),
                'II_Approved_by' => auth()->user()->id,
                'updated_at' => now(),
            ]);

        } else {

             // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'II_Approval_status' => $request->II_Approval_status,
                'II_Approval_remarks' => $request->II_Approval_remarks,
                'II_Approval_date' => now(),
                'II_Approved_by' => auth()->user()->id,
                
                'I_Approval_status' => $request->II_Approval_status,
                'III_Approval_status' => $request->II_Approval_status,
                'IV_Approval_status' => $request->II_Approval_status,
                'V_Approval_status' => $request->II_Approval_status,
                'status' => $request->II_Approval_status,
                'updated_at' => now(),
            ]);
            
        }

        return redirect()->route('employee.increament.offer.II_Approval.pending.list')->with('success', 'Submitted successfully.');
    }

    public function II_Approval_approved()
    {

        $collegeIdsRaw = DB::table('college_heads')
            ->where('college_head', auth()->user()->id)
            ->pluck('college_id'); // Example: ['1,2', '3']

        $collegeIds = $collegeIdsRaw
            ->flatMap(function ($ids) {
                return array_map('intval', array_filter(array_map('trim', explode(',', $ids))));
            })
            ->unique()
            ->values()
            ->all();

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employees.college_id', $collegeIds)
            ->whereIn('employee_increament_offer_details.status', [1,2])
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->get();

        return view('increament-offer.II-Approval.approved', compact('data'));
    }

    public function II_Approval_rejected()
    {

        $collegeIdsRaw = DB::table('college_heads')
            ->where('college_head', auth()->user()->id)
            ->pluck('college_id'); // Example: ['1,2', '3']

        $collegeIds = $collegeIdsRaw
            ->flatMap(function ($ids) {
                return array_map('intval', array_filter(array_map('trim', explode(',', $ids))));
            })
            ->unique()
            ->values()
            ->all();

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employees.college_id', $collegeIds)
            ->where('employee_increament_offer_details.status', 0)
            ->get();

        return view('increament-offer.II-Approval.rejected', compact('data'));
    }

    // II Approval End



     // III Approval Start

    public function III_Approval_Pending()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.status', 2)
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', null)
            ->get();

        return view('increament-offer.III-Approval.index', compact('data'));
    }

    public function III_Approval_edit($id)
    {
        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.id', $id)
            ->first();

            $isSubmitted = $data ? true : false;

        return view('increament-offer.III-Approval.edit', compact('data','isSubmitted'));
    }

    public function III_Approval_update(Request $request, $id)
    {

        // Validation
        $request->validate([
            'III_Approval_status' => 'required',
            'III_Approval_remarks' => 'required',
            'III_Approval_document' => 'nullable',
        ]);

         // File upload handling with old file deletion
        if ($request->hasFile('III_Approval_document')) {
            $employee_increament_offer_details = DB::table('employee_increament_offer_details')->where('id', $id)->first();

            if (!empty($employee_increament_offer_details->file)) {
                $oldPath = public_path('uploads/employee_increament_offer_details_files/' . $employee_increament_offer_details->III_Approval_document);
                if (file_exists($oldPath)) {
                    @unlink($oldPath);
                }
            }
            $file = $request->file('III_Approval_document');
            $filename = time() . '_' . preg_replace('/\s+/', '_', $file->getClientOriginalName());
            $file->move(public_path('uploads/employee_increament_offer_details_files'), $filename);

            DB::table('employee_increament_offer_details')->where('id', $id)->update(['III_Approval_document' => $filename]);
        }

        if($request->III_Approval_status == 1){

            // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'III_Approval_status' => $request->III_Approval_status,
                'III_Approval_remarks' => $request->III_Approval_remarks,
                'III_Approval_date' => now(),
                'III_Approved_by' => auth()->user()->id,
                'updated_at' => now(),
            ]);

        } else {

             // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'III_Approval_status' => $request->III_Approval_status,
                'III_Approval_remarks' => $request->III_Approval_remarks,
                'III_Approval_date' => now(),
                'III_Approved_by' => auth()->user()->id,
                
                'I_Approval_status' => $request->III_Approval_status,
                'II_Approval_status' => $request->III_Approval_status,
                'IV_Approval_status' => $request->III_Approval_status,
                'V_Approval_status' => $request->III_Approval_status,
                'status' => $request->III_Approval_status,
                'updated_at' => now(),
            ]);
            
        }

        return redirect()->route('employee.increament.offer.III_Approval.pending.list')->with('success', 'Submitted successfully.');
    }

    public function III_Approval_approved()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employee_increament_offer_details.status', [1,2])
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->get();

        return view('increament-offer.III-Approval.approved', compact('data'));
    }


    // III Approval End



     // IV Approval Start

    public function IV_Approval_Pending()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.status', 2)
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->where('employee_increament_offer_details.IV_Approval_status', null)
            ->get();

        return view('increament-offer.IV-Approval.index', compact('data'));
    }

    public function IV_Approval_edit($id)
    {
        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.id', $id)
            ->first();

            $isSubmitted = $data ? true : false;

        return view('increament-offer.IV-Approval.edit', compact('data','isSubmitted'));
    }

    public function IV_Approval_update(Request $request, $id)
    {

        // Validation
        $request->validate([
            'IV_Approval_status' => 'required',
            'IV_Approval_remarks' => 'required',
            'IV_Approval_document' => 'nullable',
        ]);

         // File upload handling with old file deletion
        if ($request->hasFile('IV_Approval_document')) {
            $employee_increament_offer_details = DB::table('employee_increament_offer_details')->where('id', $id)->first();

            if (!empty($employee_increament_offer_details->file)) {
                $oldPath = public_path('uploads/employee_increament_offer_details_files/' . $employee_increament_offer_details->IV_Approval_document);
                if (file_exists($oldPath)) {
                    @unlink($oldPath);
                }
            }
            $file = $request->file('IV_Approval_document');
            $filename = time() . '_' . preg_replace('/\s+/', '_', $file->getClientOriginalName());
            $file->move(public_path('uploads/employee_increament_offer_details_files'), $filename);

            DB::table('employee_increament_offer_details')->where('id', $id)->update(['IV_Approval_document' => $filename]);
        }

        if($request->IV_Approval_status == 1){

            // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'IV_Approval_status' => $request->IV_Approval_status,
                'IV_Approval_remarks' => $request->IV_Approval_remarks,
                'IV_Approval_date' => now(),
                'IV_Approved_by' => auth()->user()->id,
                'updated_at' => now(),
            ]);

        } else {

             // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'IV_Approval_status' => $request->IV_Approval_status,
                'IV_Approval_remarks' => $request->IV_Approval_remarks,
                'IV_Approval_date' => now(),
                'IV_Approved_by' => auth()->user()->id,
                
                'I_Approval_status' => $request->IV_Approval_status,
                'II_Approval_status' => $request->IV_Approval_status,
                'III_Approval_status' => $request->IV_Approval_status,
                'V_Approval_status' => $request->IV_Approval_status,
                'status' => $request->IV_Approval_status,
                'updated_at' => now(),
            ]);
            
        }

        return redirect()->route('employee.increament.offer.IV_Approval.pending.list')->with('success', 'Submitted successfully.');
    }

    public function IV_Approval_approved()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employee_increament_offer_details.status', [1,2])
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->where('employee_increament_offer_details.IV_Approval_status', 1)
            ->get();

        return view('increament-offer.IV-Approval.approved', compact('data'));
    }


    // IV Approval End



    // V Approval Start

    public function V_Approval_Pending()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.status', 2)
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->where('employee_increament_offer_details.IV_Approval_status', 1)
            ->where('employee_increament_offer_details.V_Approval_status', null)
            ->get();

        return view('increament-offer.V-Approval.index', compact('data'));
    }

    public function V_Approval_edit($id)
    {
        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.id', $id)
            ->first();

            $isSubmitted = $data ? true : false;

        return view('increament-offer.V-Approval.edit', compact('data','isSubmitted'));
    }

    public function V_Approval_update(Request $request, $id)
    {

        // Validation
        $request->validate([
            'V_Approval_status' => 'required',
            'V_Approval_remarks' => 'required',
            'V_Approval_document' => 'nullable',
        ]);

         // File upload handling with old file deletion
        if ($request->hasFile('V_Approval_document')) {
            $employee_increament_offer_details = DB::table('employee_increament_offer_details')->where('id', $id)->first();

            if (!empty($employee_increament_offer_details->file)) {
                $oldPath = public_path('uploads/employee_increament_offer_details_files/' . $employee_increament_offer_details->V_Approval_document);
                if (file_exists($oldPath)) {
                    @unlink($oldPath);
                }
            }
            $file = $request->file('V_Approval_document');
            $filename = time() . '_' . preg_replace('/\s+/', '_', $file->getClientOriginalName());
            $file->move(public_path('uploads/employee_increament_offer_details_files'), $filename);

            DB::table('employee_increament_offer_details')->where('id', $id)->update(['V_Approval_document' => $filename]);
        }

        if($request->V_Approval_status == 1){

            // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'V_Approval_status' => $request->V_Approval_status,
                'V_Approval_remarks' => $request->V_Approval_remarks,
                'V_Approval_date' => now(),
                'V_Approved_by' => auth()->user()->id,
                'updated_at' => now(),
            ]);

        } else {

             // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'V_Approval_status' => $request->V_Approval_status,
                'V_Approval_remarks' => $request->V_Approval_remarks,
                'V_Approval_date' => now(),
                'V_Approved_by' => auth()->user()->id,
                
                'I_Approval_status' => $request->V_Approval_status,
                'II_Approval_status' => $request->V_Approval_status,
                'III_Approval_status' => $request->V_Approval_status,
                'IV_Approval_status' => $request->V_Approval_status,
                'status' => $request->V_Approval_status,
                'updated_at' => now(),
            ]);
            
        }

        return redirect()->route('employee.increament.offer.V_Approval.pending.list')->with('success', 'Submitted successfully.');
    }

    public function V_Approval_approved()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employee_increament_offer_details.status', [1,2])
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->where('employee_increament_offer_details.IV_Approval_status', 1)
            ->where('employee_increament_offer_details.V_Approval_status', 1)
            ->get();

        return view('increament-offer.V-Approval.approved', compact('data'));
    }

    // V Approval End


     // VI Approval Start

    public function VI_Approval_Pending()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.status', 2)
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->where('employee_increament_offer_details.IV_Approval_status', 1)
            ->where('employee_increament_offer_details.V_Approval_status', 1)
            ->where('employee_increament_offer_details.VI_Approval_status', null)
            ->get();

        return view('increament-offer.VI-Approval.index', compact('data'));
    }

    public function VI_Approval_edit($id)
    {
        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.id', $id)
            ->first();

            $isSubmitted = $data ? true : false;

        return view('increament-offer.VI-Approval.edit', compact('data','isSubmitted'));
    }

    public function VI_Approval_update(Request $request, $id)
    {

        // Validation
        $request->validate([
            'VI_Approval_status' => 'required',
            'VI_Approval_remarks' => 'required',
            'VI_Approval_document' => 'nullable',
        ]);

         // File upload handling with old file deletion
        if ($request->hasFile('VI_Approval_document')) {
            $employee_increament_offer_details = DB::table('employee_increament_offer_details')->where('id', $id)->first();

            if (!empty($employee_increament_offer_details->file)) {
                $oldPath = public_path('uploads/employee_increament_offer_details_files/' . $employee_increament_offer_details->VI_Approval_document);
                if (file_exists($oldPath)) {
                    @unlink($oldPath);
                }
            }
            $file = $request->file('VI_Approval_document');
            $filename = time() . '_' . preg_replace('/\s+/', '_', $file->getClientOriginalName());
            $file->move(public_path('uploads/employee_increament_offer_details_files'), $filename);

            DB::table('employee_increament_offer_details')->where('id', $id)->update(['VI_Approval_document' => $filename]);
        }


            // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'VI_Approval_status' => $request->VI_Approval_status,
                'VI_Approval_remarks' => $request->VI_Approval_remarks,
                'VI_Approval_date' => now(),
                'VI_Approved_by' => auth()->user()->id,
                'updated_at' => now(),
            ]);

        return redirect()->route('employee.increament.offer.VI_Approval.pending.list')->with('success', 'Submitted successfully.');
    }

    public function VI_Approval_approved()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employee_increament_offer_details.status', [1,2])
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->where('employee_increament_offer_details.IV_Approval_status', 1)
            ->where('employee_increament_offer_details.V_Approval_status', 1)
            ->where('employee_increament_offer_details.VI_Approval_status', 1)
            ->get();

        return view('increament-offer.VI-Approval.approved', compact('data'));
    }

    // VI Approval End



     // VII Approval Start

    public function VII_Approval_Pending()
    {

        $collegeIdsRaw = DB::table('college_heads')
            ->where('college_head', auth()->user()->id)
            ->pluck('college_id'); // Example: ['1,2', '3']

        $collegeIds = $collegeIdsRaw
            ->flatMap(function ($ids) {
                return array_map('intval', array_filter(array_map('trim', explode(',', $ids))));
            })
            ->unique()
            ->values()
            ->all();


        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employees.college_id', $collegeIds)
            ->where('employee_increament_offer_details.status', 2)
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->where('employee_increament_offer_details.IV_Approval_status', 1)
            ->where('employee_increament_offer_details.V_Approval_status', 1)
            ->where('employee_increament_offer_details.VI_Approval_status', 1)
            ->where('employee_increament_offer_details.VII_Approval_status', null)
            ->get();

        return view('increament-offer.VII-Approval.index', compact('data'));
    }

    public function VII_Approval_edit($id)
    {
        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.id', $id)
            ->first();

            $isSubmitted = $data ? true : false;

        return view('increament-offer.VII-Approval.edit', compact('data','isSubmitted'));
    }

    public function VII_Approval_update(Request $request, $id)
    {

        // Validation
        $request->validate([
            'VII_Approval_status' => 'required',
            'VII_Approval_remarks' => 'required',
            'VII_Approval_document' => 'nullable',
        ]);

         // File upload handling with old file deletion
        if ($request->hasFile('VII_Approval_document')) {
            $employee_increament_offer_details = DB::table('employee_increament_offer_details')->where('id', $id)->first();

            if (!empty($employee_increament_offer_details->file)) {
                $oldPath = public_path('uploads/employee_increament_offer_details_files/' . $employee_increament_offer_details->VII_Approval_document);
                if (file_exists($oldPath)) {
                    @unlink($oldPath);
                }
            }
            $file = $request->file('VII_Approval_document');
            $filename = time() . '_' . preg_replace('/\s+/', '_', $file->getClientOriginalName());
            $file->move(public_path('uploads/employee_increament_offer_details_files'), $filename);

            DB::table('employee_increament_offer_details')->where('id', $id)->update(['VII_Approval_document' => $filename]);
        }


        // update new record for this year
        DB::table('employee_increament_offer_details')->where('id', $id)->update([

            'VII_Approval_status' => $request->VII_Approval_status,
            'VII_Approval_remarks' => $request->VII_Approval_remarks,
            'VII_Approval_date' => now(),
            'VII_Approved_by' => auth()->user()->id,
            'updated_at' => now(),
        ]);


        return redirect()->route('employee.increament.offer.VII_Approval.pending.list')->with('success', 'Submitted successfully.');
    }

    public function VII_Approval_approved()
    {


        $collegeIdsRaw = DB::table('college_heads')
            ->where('college_head', auth()->user()->id)
            ->pluck('college_id'); // Example: ['1,2', '3']

        $collegeIds = $collegeIdsRaw
            ->flatMap(function ($ids) {
                return array_map('intval', array_filter(array_map('trim', explode(',', $ids))));
            })
            ->unique()
            ->values()
            ->all();

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employees.college_id', $collegeIds)
            ->whereIn('employee_increament_offer_details.status', [1,2])
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->where('employee_increament_offer_details.IV_Approval_status', 1)
            ->where('employee_increament_offer_details.V_Approval_status', 1)
            ->where('employee_increament_offer_details.VI_Approval_status', 1)
            ->where('employee_increament_offer_details.VII_Approval_status', 1)
            ->get();

        return view('increament-offer.VII-Approval.approved', compact('data'));
    }

    // VII Approval End



     // VIII Approval Start

    public function VIII_Approval_Pending()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.status', 2)
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->where('employee_increament_offer_details.IV_Approval_status', 1)
            ->where('employee_increament_offer_details.V_Approval_status', 1)
            ->where('employee_increament_offer_details.VI_Approval_status', 1)
            ->where('employee_increament_offer_details.VII_Approval_status', 1)
            ->where('employee_increament_offer_details.VIII_Approval_status', null)
            ->get();

        return view('increament-offer.VIII-Approval.index', compact('data'));
    }

    public function VIII_Approval_edit($id)
    {
        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->where('employee_increament_offer_details.id', $id)
            ->first();

            $isSubmitted = $data ? true : false;

        return view('increament-offer.VIII-Approval.edit', compact('data','isSubmitted'));
    }

    public function VIII_Approval_update(Request $request, $id)
    {

        // Validation
        $request->validate([
            'VIII_Approval_status' => 'required',
            'VIII_Approval_remarks' => 'required',
            'VIII_Approval_document' => 'nullable',
        ]);

         // File upload handling with old file deletion
        if ($request->hasFile('VIII_Approval_document')) {
            $employee_increament_offer_details = DB::table('employee_increament_offer_details')->where('id', $id)->first();

            if (!empty($employee_increament_offer_details->file)) {
                $oldPath = public_path('uploads/employee_increament_offer_details_files/' . $employee_increament_offer_details->VIII_Approval_document);
                if (file_exists($oldPath)) {
                    @unlink($oldPath);
                }
            }
            $file = $request->file('VIII_Approval_document');
            $filename = time() . '_' . preg_replace('/\s+/', '_', $file->getClientOriginalName());
            $file->move(public_path('uploads/employee_increament_offer_details_files'), $filename);

            DB::table('employee_increament_offer_details')->where('id', $id)->update(['VIII_Approval_document' => $filename]);
        }


            // update new record for this year
            DB::table('employee_increament_offer_details')->where('id', $id)->update([

                'VIII_Approval_status' => $request->VIII_Approval_status,
                'VIII_Approval_remarks' => $request->VIII_Approval_remarks,
                'VIII_Approval_date' => now(),
                'VIII_Approved_by' => auth()->user()->id,
                'updated_at' => now(),
            ]);


        return redirect()->route('employee.increament.offer.VIII_Approval.pending.list')->with('success', 'Submitted successfully.');
    }

    public function VIII_Approval_approved()
    {

        $data = DB::table('employee_increament_offer_details')
            ->leftJoin('employees', 'employee_increament_offer_details.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->select(
                'employee_increament_offer_details.*',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name',
                'employees.joining_date',
            )
            ->whereIn('employee_increament_offer_details.status', [1,2])
            ->where('employee_increament_offer_details.I_Approval_status', 1)
            ->where('employee_increament_offer_details.II_Approval_status', 1)
            ->where('employee_increament_offer_details.III_Approval_status', 1)
            ->where('employee_increament_offer_details.IV_Approval_status', 1)
            ->where('employee_increament_offer_details.V_Approval_status', 1)
            ->where('employee_increament_offer_details.VI_Approval_status', 1)
            ->where('employee_increament_offer_details.VII_Approval_status', 1)
            ->where('employee_increament_offer_details.VIII_Approval_status', 1)
            ->get();

        return view('increament-offer.VIII-Approval.approved', compact('data'));
    }

    // VIII Approval End


    


}
