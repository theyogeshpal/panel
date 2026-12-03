<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GPFWithdrawController extends Controller
{

    public function index()
    {

        // $gpf_withdrawal_details = [];
        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 2)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        $employee = DB::table('employees')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')

            ->Join('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->Join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->Join('gradepayvalues','salary_basics.gradepayvalue_id','=','gradepayvalues.id')
            ->Join('employee_gpf','employees.id','=','employee_gpf.employee_id')
            ->where('employees.id', auth()->user()->id)
            ->select(
                'employees.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
                'employee_bank_accounts.account_number',
                'employee_bank_accounts.id as bank_detail_id',
                'gradepayvalues.gradepayvalue_name',
                'gradepays.grade_pay_band',
                'employee_gpf.acc_no_gpf',
            )
            ->first();

        return view('gpf-withdraw.index', compact('employee','gpf_withdrawal_details'));
    }

    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'college_id' => 'required',
            'department_id' => 'required',
            'employee_id' => 'required',
            'designation_id' => 'required',
            'acc_no_gpf' => 'required',
            'account_number' => 'required',
            'bank_detail_id' => 'required',
            'pay_scale' => 'required',
            'basic_salary' => 'required',
            'joining_date' => 'required',
            'retirement_date' => 'required',
            'expected_final_withdrawal' => 'required',
            'purpose_of_the_final_withdrawal' => 'required',
            'rule_under_which_the_request_was_made' => 'required',
            'before_withdrawal_year' => 'nullable',
            'fund_received_other_sources' => 'nullable',
            'document_file' => 'nullable',

            'status' => 'required',

        ]);


        // Handle file upload
        $filename = null;
        if ($request->hasFile('document_file')) {
            $file = $request->file('document_file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/gpf_withdrawal_files'), $filename);
        }

        // Create GPF Withdeawal using DB Query
        DB::table('gpf_withdrawal')->insertGetId([
            'college_id'                            => $request->college_id,
            'department_id'                         => $request->department_id,
            'employee_id'                           => $request->employee_id,
            'designation_id'                        => $request->designation_id,
            'acc_no_gpf'                            => $request->acc_no_gpf,
            'account_number'                        => $request->account_number,
            'bank_detail_id'                        => $request->bank_detail_id,
            'pay_scale'                             => $request->pay_scale,
            'basic_salary'                          => $request->basic_salary,
            'joining_date'                          => $request->joining_date,
            'retirement_date'                       => $request->retirement_date,
            'expected_final_withdrawal'             => $request->expected_final_withdrawal,
            'purpose_of_the_final_withdrawal'       => $request->purpose_of_the_final_withdrawal,
            'rule_under_which_the_request_was_made' => $request->rule_under_which_the_request_was_made,
            'before_withdrawal_year'                => $request->before_withdrawal_year,
            'fund_received_other_sources'           => $request->fund_received_other_sources,
            'document_file'                         => $filename,
            'status'                                => $request->status,
            'I_Approval_status'                     => 2,
            'II_Approval_status'                    => 2,
            'III_Approval_status'                   => 2,
            'IV_Approval_status'                    => 2,
            'created_at'                            => now(),
            'updated_at'                            => now(),
        ]);


        return redirect()->route('gpf.withdraw.index')->with('success', 'GPF Withdeawal added successfully.');
    }

    public function edit($id)
    {
        // Fetch the GPF Withdeawal record
        $gpf_withdrawal = DB::table('gpf_withdrawal')->where('id', $id)->first();

        $employee = DB::table('employees')
        ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
        ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
        ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
        ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
        ->leftJoin('employee_bank_accounts', 'employees.id', '=', 'employee_bank_accounts.employee_id')

        ->Join('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
        ->Join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
        ->Join('gradepayvalues','salary_basics.gradepayvalue_id','=','gradepayvalues.id')
        ->Join('employee_gpf','employees.id','=','employee_gpf.employee_id')
        ->where('employees.id', auth()->user()->id)
        ->select(
            'employees.*',
            'employees.first_name',
            'employees.last_name',
            'name_prefixes.prefix_name',
            'colleges.name as college_name',
            'departments.department_name',
            'designations.designation_name',
            'employee_bank_accounts.account_number',
            'employee_bank_accounts.id as bank_detail_id',
            'gradepayvalues.gradepayvalue_name',
            'gradepays.grade_pay_band',
            'employee_gpf.acc_no_gpf',
        )
        ->first();
        // Return view with data
        return view('gpf-withdraw.edit', compact('gpf_withdrawal', 'employee'));
    }
    public function update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'college_id' => 'required',
            'department_id' => 'required',
            'employee_id' => 'required',
            'designation_id' => 'required',
            'acc_no_gpf' => 'required',
            'account_number' => 'required',
            'bank_detail_id' => 'required',
            'pay_scale' => 'required',
            'basic_salary' => 'required',
            'joining_date' => 'required',
            'retirement_date' => 'required',
            'expected_final_withdrawal' => 'required',
            'purpose_of_the_final_withdrawal' => 'required',
            'rule_under_which_the_request_was_made' => 'required',
            'before_withdrawal_year' => 'nullable',
            'fund_received_other_sources' => 'nullable',
            'document_file' => 'nullable',
        ]);

        $existingRecord = DB::table('gpf_withdrawal')->where('id', $id)->first();
        // Handle file upload if exists

        if ($request->hasFile('document_file')) {
            $file = $request->file('document_file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));

            // Define upload path
            $uploadPath = public_path('uploads/gpf_withdrawal_files');

            // Create directory if not exists
            if (!file_exists($uploadPath)) {
                mkdir($uploadPath, 0777, true);
            }

            // Delete old file if exists
            if (!empty($existingRecord->document_file) && file_exists($uploadPath . '/' . $existingRecord->document_file)) {
                unlink($uploadPath . '/' . $existingRecord->document_file);
            }

            // Move new file
            $file->move($uploadPath, $filename);

            // Add file name to update data
            $updateData['file'] = $filename;
        } else {
            $filename = $existingRecord->document_file;
        }


        // Update the GPF Withdeawal record
        DB::table('gpf_withdrawal')->where('id', $id)->update([
            'college_id'                            => $request->college_id,
            'department_id'                         => $request->department_id,
            'employee_id'                           => $request->employee_id,
            'designation_id'                        => $request->designation_id,
            'acc_no_gpf'                            => $request->acc_no_gpf,
            'account_number'                        => $request->account_number,
            'bank_detail_id'                        => $request->bank_detail_id,
            'pay_scale'                             => $request->pay_scale,
            'basic_salary'                          => $request->basic_salary,
            'joining_date'                          => $request->joining_date,
            'retirement_date'                       => $request->retirement_date,
            'expected_final_withdrawal'             => $request->expected_final_withdrawal,
            'purpose_of_the_final_withdrawal'       => $request->purpose_of_the_final_withdrawal,
            'rule_under_which_the_request_was_made' => $request->rule_under_which_the_request_was_made,
            'before_withdrawal_year'                => $request->before_withdrawal_year,
            'fund_received_other_sources'           => $request->fund_received_other_sources,
            'document_file'                         => $filename,
            'status'                                => $request->status,
            'I_Approval_status'                     => 2,
            'II_Approval_status'                    => 2,
            'III_Approval_status'                   => 2,
            'IV_Approval_status'                    => 2,
            'updated_at'                            => now(),
        ]);


        // Redirect with success message
        return redirect()->route('gpf.withdraw.index')->with('success', 'GPF Withdeawal updated successfully.');
    }
    public function destroy($id)
    {
        DB::beginTransaction();

        try {

            DB::table('gpf_withdrawal')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('gpf.withdraw.index')->with('success', 'GPF Withdeawal deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('gpf.withdraw.index')->with('error', 'Failed to delete GPF Withdeawal.');
        }
    }

    // public function view($id)
    // {
    //     // Fetch the GPF Withdeawal record

    //     $departments = DB::table('departments')
    //         ->pluck('department_name', 'id');

    //     $stores = DB::connection('mysql_second')
    //         ->table('stores')
    //         ->pluck('store_name', 'id');

    //     $indentBook = DB::table('indent_books')->where('id', $id)->first();

    //     if ($indentBook) {
    //         $store = DB::connection('mysql_second')->table('stores')->where('id', $indentBook->store_id)->first();

    //         $indentBook->store_name = $stores[$indentBook->store_id] ?? '';

    //         if ($store) {
    //             $indentBook->department_name = $departments[$store->department] ?? '';
    //         } else {
    //             $indentBook->department_name = '';
    //         }
    //     }


    //     // Fetch the associated assets for the GPF Withdeawal

    //     $common_item_masters = DB::connection('mysql_second')->table('common_item_masters')->get()->keyBy('id');

    //     $categories = DB::connection('mysql_second')->table('categories')->pluck('category_name', 'id');
    //     $sub_category_masters = DB::connection('mysql_second')->table('sub_category_masters')->pluck('sub_category_name', 'id');
    //     $unit_masters = DB::connection('mysql_second')->table('unit_masters')->pluck('unit_name', 'id');

    //     $indent_books_details = DB::table('indent_books_details')->where('indent_book_id', $id)->get();

    //     foreach ($indent_books_details as $item) {
    //         $item_data = $common_item_masters[$item->asset_id] ?? null;

    //         if ($item_data) {
    //             $item->asset_name = $item_data->item_name;
    //             $item->category_name = $categories[$item_data->category_id] ?? 'N/A';
    //             $item->sub_category_name = $sub_category_masters[$item_data->sub_category_id] ?? 'N/A';
    //             $item->unit_name = $unit_masters[$item_data->unit_id] ?? 'N/A';
    //         }
    //     }




    //     // Fetch the available store masters and assets to populate dropdowns
    //     $storeMasters = DB::connection('mysql_second')->table('stores')->get();
    //     $common_item_master = DB::connection('mysql_second')->table('common_item_masters')->get();

    //     // Return view with data
    //     return view('indent-book.view', compact('indentBook', 'indent_books_details', 'storeMasters', 'common_item_master'));
    // }



    // approved list
    public function approved_list()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 1)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();

        // dd($storeMasters);
        return view('gpf-withdraw.approved', compact('gpf_withdrawal_details'));
    }

    // rejected list
    public function rejected_list()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 0)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.rejected', compact('gpf_withdrawal_details'));
    }



    // I Approval start

    public function I_Approval_pending()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 2)
            ->where('gpf_withdrawal.I_Approval_status', 2)
            ->where('gpf_withdrawal.II_Approval_status', 2)
            ->where('gpf_withdrawal.III_Approval_status', 2)
            ->where('gpf_withdrawal.IV_Approval_status', 2)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.I_Approval.pending', compact('gpf_withdrawal_details'));
    }

    public function I_Approval_edit($id)
    {
        // Fetch the GPF Withdeawal record

        $gpf_withdrawal = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')
            ->where('gpf_withdrawal.id', $id)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->first();

        // Return view with data
        return view('gpf-withdraw.I_Approval.edit', compact('gpf_withdrawal'));
    }

    public function I_Approval_update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'I_Approval_status' => 'required',
            'I_Approval_remarks' => 'required',
            'I_Approval_document_file' => 'nullable',
        ]);

        // Handle file upload
        $filename = null;
        if ($request->hasFile('I_Approval_document_file')) {
            $file = $request->file('I_Approval_document_file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/gpf_withdrawal_files'), $filename);
        }

        if ($request->I_Approval_status == 1) {
            // Update the GPF Withdeawal record
            DB::table('gpf_withdrawal')->where('id', $id)->update([

                'I_Approval_remarks'            => $request->I_Approval_remarks,
                'I_Approval_approved_date'      => now(),
                'I_Approval_document_file'      => $filename,
                'I_Approval_status'             => $request->I_Approval_status,

                'updated_at' => now(),
            ]);
        } else {

            DB::table('gpf_withdrawal')->where('id', $id)->update([

                'I_Approval_remarks'            => $request->I_Approval_remarks,
                'I_Approval_rejected_date'      => now(),
                'I_Approval_document_file'      => $filename,

                'I_Approval_status' => 0,
                'II_Approval_status' => 0,
                'III_Approval_status' => 0,
                'IV_Approval_status' => 0,
                'status' => 0,

                'updated_at' => now(),
            ]);
        }

        // Redirect with success message
        return redirect()->route('gpf.withdraw.I_Approval.pending.list')->with('success', 'GPF Withdeawal updated successfully.');
    }

    public function I_Approval_approved()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->whereIn('gpf_withdrawal.status', [1,2])
            ->where('gpf_withdrawal.I_Approval_status', 1)

            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.I_Approval.approved', compact('gpf_withdrawal_details'));
    }
    public function I_Approval_rejected()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 0)
            ->where('gpf_withdrawal.I_Approval_status', 0)
            ->where('gpf_withdrawal.II_Approval_status', 0)
            ->where('gpf_withdrawal.III_Approval_status', 0)
            ->where('gpf_withdrawal.IV_Approval_status', 0)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.I_Approval.rejected', compact('gpf_withdrawal_details'));
    }

    // I Approval end

    // II Approval start

    public function II_Approval_pending()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 2)
            ->where('gpf_withdrawal.I_Approval_status', 1)
            ->where('gpf_withdrawal.II_Approval_status', 2)
            ->where('gpf_withdrawal.III_Approval_status', 2)
            ->where('gpf_withdrawal.IV_Approval_status', 2)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.II_Approval.pending', compact('gpf_withdrawal_details'));
    }

    public function II_Approval_edit($id)
    {
        // Fetch the GPF Withdeawal record

        $gpf_withdrawal = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')
            ->where('gpf_withdrawal.id', $id)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->first();

        // Return view with data
        return view('gpf-withdraw.II_Approval.edit', compact('gpf_withdrawal'));
    }

    public function II_Approval_update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'II_Approval_status' => 'required',
            'II_Approval_remarks' => 'required',
            'II_Approval_document_file' => 'nullable',
        ]);

        // Handle file upload
        $filename = null;
        if ($request->hasFile('II_Approval_document_file')) {
            $file = $request->file('II_Approval_document_file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/gpf_withdrawal_files'), $filename);
        }

        if ($request->II_Approval_status == 1) {
            // Update the GPF Withdeawal record
            DB::table('gpf_withdrawal')->where('id', $id)->update([

                'II_Approval_remarks'            => $request->II_Approval_remarks,
                'II_Approval_approved_date'      => now(),
                'II_Approval_document_file'      => $filename,
                'II_Approval_status'             => $request->II_Approval_status,

                'updated_at' => now(),
            ]);
        } else {

            DB::table('gpf_withdrawal')->where('id', $id)->update([

                'II_Approval_remarks'            => $request->II_Approval_remarks,
                'II_Approval_rejected_date'      => now(),
                'II_Approval_document_file'      => $filename,

                'I_Approval_status' => 0,
                'II_Approval_status' => 0,
                'III_Approval_status' => 0,
                'IV_Approval_status' => 0,
                'status' => 0,

                'updated_at' => now(),
            ]);
        }

        // Redirect with success message
        return redirect()->route('gpf.withdraw.II_Approval.pending.list')->with('success', 'GPF Withdeawal updated successfully.');
    }

    public function II_Approval_approved()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->whereIn('gpf_withdrawal.status', [1,2])
            ->where('gpf_withdrawal.I_Approval_status', 1)
            ->where('gpf_withdrawal.II_Approval_status', 1)

            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.II_Approval.approved', compact('gpf_withdrawal_details'));
    }
    public function II_Approval_rejected()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 0)
            ->where('gpf_withdrawal.I_Approval_status', 0)
            ->where('gpf_withdrawal.II_Approval_status', 0)
            ->where('gpf_withdrawal.III_Approval_status', 0)
            ->where('gpf_withdrawal.IV_Approval_status', 0)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.II_Approval.rejected', compact('gpf_withdrawal_details'));
    }

    // II Approval end

    // III Approval start


    public function III_Approval_pending()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 2)
            ->where('gpf_withdrawal.I_Approval_status', 1)
            ->where('gpf_withdrawal.II_Approval_status', 1)
            ->where('gpf_withdrawal.III_Approval_status', 2)
            ->where('gpf_withdrawal.IV_Approval_status', 2)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.III_Approval.pending', compact('gpf_withdrawal_details'));
    }

    public function III_Approval_edit($id)
    {
        // Fetch the GPF Withdeawal record

        $gpf_withdrawal = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')
            ->where('gpf_withdrawal.id', $id)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->first();

        // Return view with data
        return view('gpf-withdraw.III_Approval.edit', compact('gpf_withdrawal'));
    }

    public function III_Approval_update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'III_Approval_status' => 'required',
            'III_Approval_remarks' => 'required',
            'III_Approval_document_file' => 'nullable',
        ]);

        // Handle file upload
        $filename = null;
        if ($request->hasFile('III_Approval_document_file')) {
            $file = $request->file('III_Approval_document_file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/gpf_withdrawal_files'), $filename);
        }

        if ($request->III_Approval_status == 1) {
            // Update the GPF Withdeawal record
            DB::table('gpf_withdrawal')->where('id', $id)->update([

                'III_Approval_remarks'            => $request->III_Approval_remarks,
                'III_Approval_approved_date'      => now(),
                'III_Approval_document_file'      => $filename,
                'III_Approval_status'             => $request->III_Approval_status,

                'updated_at' => now(),
            ]);
        } else {

            DB::table('gpf_withdrawal')->where('id', $id)->update([

                'III_Approval_remarks'            => $request->III_Approval_remarks,
                'III_Approval_rejected_date'      => now(),
                'III_Approval_document_file'      => $filename,

                'I_Approval_status' => 0,
                'II_Approval_status' => 0,
                'III_Approval_status' => 0,
                'IV_Approval_status' => 0,
                'status' => 0,

                'updated_at' => now(),
            ]);
        }

        // Redirect with success message
        return redirect()->route('gpf.withdraw.III_Approval.pending.list')->with('success', 'GPF Withdeawal updated successfully.');
    }

    public function III_Approval_approved()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->whereIn('gpf_withdrawal.status', [1,2])
            ->where('gpf_withdrawal.I_Approval_status', 1)
            ->where('gpf_withdrawal.II_Approval_status', 1)
            ->where('gpf_withdrawal.III_Approval_status', 1)

            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.III_Approval.approved', compact('gpf_withdrawal_details'));
    }
    public function III_Approval_rejected()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 0)
            ->where('gpf_withdrawal.I_Approval_status', 0)
            ->where('gpf_withdrawal.II_Approval_status', 0)
            ->where('gpf_withdrawal.III_Approval_status', 0)
            ->where('gpf_withdrawal.IV_Approval_status', 0)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.III_Approval.rejected', compact('gpf_withdrawal_details'));
    }

    // III Approval end

    // IV Approval start

    public function IV_Approval_pending()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 2)
            ->where('gpf_withdrawal.I_Approval_status', 1)
            ->where('gpf_withdrawal.II_Approval_status', 1)
            ->where('gpf_withdrawal.III_Approval_status', 1)
            ->where('gpf_withdrawal.IV_Approval_status', 2)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.IV_Approval.pending', compact('gpf_withdrawal_details'));
    }

    public function IV_Approval_edit($id)
    {
        // Fetch the GPF Withdeawal record

        $gpf_withdrawal = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')
            ->where('gpf_withdrawal.id', $id)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->first();

        // Return view with data
        return view('gpf-withdraw.IV_Approval.edit', compact('gpf_withdrawal'));
    }

    public function IV_Approval_update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'IV_Approval_status' => 'required',
            'IV_Approval_remarks' => 'required',
            'IV_Approval_document_file' => 'nullable',
        ]);

        // Handle file upload
        $filename = null;
        if ($request->hasFile('IV_Approval_document_file')) {
            $file = $request->file('IV_Approval_document_file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/gpf_withdrawal_files'), $filename);
        }

        if ($request->IV_Approval_status == 1) {
            // Update the GPF Withdeawal record
            DB::table('gpf_withdrawal')->where('id', $id)->update([

                'IV_Approval_remarks'            => $request->IV_Approval_remarks,
                'IV_Approval_approved_date'      => now(),
                'IV_Approval_document_file'      => $filename,
                'IV_Approval_status'             => $request->IV_Approval_status,
                'status'                         => 1,

                'updated_at' => now(),
            ]);
        } else {

            DB::table('gpf_withdrawal')->where('id', $id)->update([

                'IV_Approval_remarks'            => $request->IV_Approval_remarks,
                'IV_Approval_rejected_date'      => now(),
                'IV_Approval_document_file'      => $filename,

                'I_Approval_status' => 0,
                'II_Approval_status' => 0,
                'III_Approval_status' => 0,
                'IV_Approval_status' => 0,
                'status' => 0,

                'updated_at' => now(),
            ]);
        }

        // Redirect with success message
        return redirect()->route('gpf.withdraw.IV_Approval.pending.list')->with('success', 'GPF Withdeawal updated successfully.');
    }

    public function IV_Approval_approved()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->whereIn('gpf_withdrawal.status', [1])
            ->where('gpf_withdrawal.I_Approval_status', 1)
            ->where('gpf_withdrawal.II_Approval_status', 1)
            ->where('gpf_withdrawal.III_Approval_status', 1)
            ->where('gpf_withdrawal.IV_Approval_status', 1)

            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.IV_Approval.approved', compact('gpf_withdrawal_details'));
    }
    public function IV_Approval_rejected()
    {

        $gpf_withdrawal_details = DB::table('gpf_withdrawal')
            ->leftJoin('employees', 'gpf_withdrawal.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'gpf_withdrawal.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'gpf_withdrawal.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'gpf_withdrawal.designation_id', '=', 'designations.id')
            ->leftJoin('employee_bank_accounts', 'gpf_withdrawal.id', '=', 'employee_bank_accounts.employee_id')

            // ->where('gpf_withdrawal.employee_id', auth()->user()->id)
            ->where('gpf_withdrawal.status', 0)
            ->where('gpf_withdrawal.I_Approval_status', 0)
            ->where('gpf_withdrawal.II_Approval_status', 0)
            ->where('gpf_withdrawal.III_Approval_status', 0)
            ->where('gpf_withdrawal.IV_Approval_status', 0)
            ->select(
                    'gpf_withdrawal.*',
                    'employees.first_name',
                    'employees.last_name',
                    'name_prefixes.prefix_name',
                    'colleges.name as college_name',
                    'departments.department_name',
                    'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('gpf-withdraw.IV_Approval.rejected', compact('gpf_withdrawal_details'));
    }

    // IV Approval end

}
