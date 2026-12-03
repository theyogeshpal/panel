<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class IndentBookController extends Controller
{
    function generateBookNo()
    {
        $lastBook = DB::table('indent_books')->orderBy('id', 'desc')->first();

        if ($lastBook && is_numeric($lastBook->book_no)) {
            $lastNumber = intval($lastBook->book_no);
            $newNumber = $lastNumber + 1;
        } else {
            $newNumber = 1;
        }

        return (string) $newNumber;
    }


    public function index()
    {
        $book_no = $this->generateBookNo();

        $common_item_masters = DB::connection('mysql_second')->table('common_item_masters')->get();



        $store_data = DB::connection('mysql_second')
            ->table('stores')
            ->pluck('store_name', 'id');

        $indent_books_details = DB::table('indent_books')->where('user_id', auth()->user()->id)->where('status', 2)->orderBy('id', 'DESC')->get();

        foreach ($indent_books_details as $item) {
            $item->store_name = $store_data[$item->store_id] ?? 'N/A';
        }

        $employee = Employee::where('id', auth()->user()->id)->first();


        $storeMasters = DB::connection('mysql_second')->table('stores')
            ->where('collage_name', $employee->college_id)
            ->where('department', $employee->department_id)
            ->where('is_central_store', 0)
            ->first();
        // dd($storeMasters);
        return view('indent-book.index', compact('storeMasters', 'common_item_masters', 'indent_books_details', 'book_no'));
    }

    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'store_name' => 'required',
            'book_no' => 'required|unique:indent_books,book_no',
            'book_date' => 'required',
            'asset_name.*' => 'required',
            'qty_required.*' => 'required',
            'status' => 'required',

        ]);


        // Create Indent Book using DB Query
        $indentBookId = DB::table('indent_books')->insertGetId([
            'store_id' => $request->store_name,
            'book_no' => $request->book_no,
            'date' => $request->book_date,
            'user_id' => auth()->user()->id,
            'status' => $request->status,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        // dd( $directPurchaseId);

        // Create Asset Details using DB Query
        foreach ($request->asset_name as $index => $assetId) {
            $indent_book_assets =  DB::table('indent_books_details')->insert([
                'indent_book_id' => $indentBookId,
                'asset_id' => $assetId,
                'qty_required' => $request->qty_required[$index],
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
        // dd( $direct_purchase_assets);

        return redirect()->route('indent.book.index')->with('success', 'Indent Book added successfully.');
    }

    public function edit($id)
    {
        // Fetch the Indent Book record
        $indentBook = DB::table('indent_books')->where('id', $id)->first();

        $common_item_masters = DB::connection('mysql_second')->table('common_item_masters')->get()->keyBy('id');

        $categories = DB::connection('mysql_second')->table('categories')->pluck('category_name', 'id');
        $sub_category_masters = DB::connection('mysql_second')->table('sub_category_masters')->pluck('sub_category_name', 'id');
        $unit_masters = DB::connection('mysql_second')->table('unit_masters')->pluck('unit_name', 'id');

        $indent_books_details = DB::table('indent_books_details')->where('indent_book_id', $id)->get();

        foreach ($indent_books_details as $item) {
            $item_data = $common_item_masters[$item->asset_id] ?? null;

            if ($item_data) {
                $item->item_name = $item_data->item_name;
                $item->category_name = $categories[$item_data->category_id] ?? 'N/A';
                $item->sub_category_name = $sub_category_masters[$item_data->sub_category_id] ?? 'N/A';
                $item->unit_name = $unit_masters[$item_data->unit_id] ?? 'N/A';
            }
        }
        // Fetch the available store masters and assets to populate dropdowns
        $employee = Employee::where('id', auth()->user()->id)->first();

        $storeMasters = DB::connection('mysql_second')->table('stores')
            ->where('collage_name', $employee->college_id)
            ->where('department', $employee->department_id)
            ->where('is_central_store', 0)
            ->first();


        $common_item_master = DB::connection('mysql_second')->table('common_item_masters')->get();

        // Return view with data
        return view('indent-book.edit', compact('indentBook', 'indent_books_details', 'storeMasters', 'common_item_master'));
    }

    public function update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'store_name' => 'required',
            'book_no' => 'required|unique:indent_books,book_no,' . $id,
            'book_date' => 'required',
            'asset_name.*' => 'required',
            'qty_required.*' => 'required',
            'status' => 'required',
        ]);

        // Update the Indent Book record
        DB::table('indent_books')->where('id', $id)->update([
            'store_id' => $request->store_name,
            'book_no' => $request->book_no,
            'date' => $request->book_date,
            'user_id' => auth()->user()->id,
            'status' => $request->status,
            'updated_at' => now(),
        ]);

        // Delete old asset details (if needed)
        DB::table('indent_books_details')->where('indent_book_id', $id)->delete();

        // Insert updated asset details
        foreach ($request->asset_name as $index => $assetId) {
            DB::table('indent_books_details')->insert([
                'indent_book_id' => $id,
                'asset_id' => $assetId,
                'qty_required' => $request->qty_required[$index],
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Redirect with success message
        return redirect()->route('indent.book.index')->with('success', 'Indent Book updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('indent_books_details')->where('indent_book_id', $id)->delete();

            DB::table('indent_books')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('indent.book.index')->with('success', 'Indent Book deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('indent.book.index')->with('error', 'Failed to delete Indent Book.');
        }
    }



    public function view($id)
    {
        // Fetch the Indent Book record

        $departments = DB::table('departments')
            ->pluck('department_name', 'id');

        $stores = DB::connection('mysql_second')
            ->table('stores')
            ->pluck('store_name', 'id');

        $indentBook = DB::table('indent_books')->where('id', $id)->first();

        if ($indentBook) {
            $store = DB::connection('mysql_second')->table('stores')->where('id', $indentBook->store_id)->first();

            $indentBook->store_name = $stores[$indentBook->store_id] ?? '';

            if ($store) {
                $indentBook->department_name = $departments[$store->department] ?? '';
            } else {
                $indentBook->department_name = '';
            }
        }


        // Fetch the associated assets for the indent book

        $common_item_masters = DB::connection('mysql_second')->table('common_item_masters')->get()->keyBy('id');

        $categories = DB::connection('mysql_second')->table('categories')->pluck('category_name', 'id');
        $sub_category_masters = DB::connection('mysql_second')->table('sub_category_masters')->pluck('sub_category_name', 'id');
        $unit_masters = DB::connection('mysql_second')->table('unit_masters')->pluck('unit_name', 'id');

        $indent_books_details = DB::table('indent_books_details')->where('indent_book_id', $id)->get();

        foreach ($indent_books_details as $item) {
            $item_data = $common_item_masters[$item->asset_id] ?? null;

            if ($item_data) {
                $item->asset_name = $item_data->item_name;
                $item->category_name = $categories[$item_data->category_id] ?? 'N/A';
                $item->sub_category_name = $sub_category_masters[$item_data->sub_category_id] ?? 'N/A';
                $item->unit_name = $unit_masters[$item_data->unit_id] ?? 'N/A';
            }
        }




        // Fetch the available store masters and assets to populate dropdowns
        $storeMasters = DB::connection('mysql_second')->table('stores')->get();
        $common_item_master = DB::connection('mysql_second')->table('common_item_masters')->get();

        // Return view with data
        return view('indent-book.view', compact('indentBook', 'indent_books_details', 'storeMasters', 'common_item_master'));
    }


    public function getItemDetails($id)
    {
        $categories = DB::connection('mysql_second')
            ->table('categories')
            ->pluck('category_name', 'id');

        $subCategories = DB::connection('mysql_second')
            ->table('sub_category_masters')
            ->pluck('sub_category_name', 'id');

        $units = DB::connection('mysql_second')
            ->table('unit_masters')
            ->pluck('unit_name', 'id');

        $item = DB::connection('mysql_second')
            ->table('common_item_masters')
            ->where('id', $id)
            ->first();

        // Correct data mapping
        if ($item) {
            $item->category_name = $categories[$item->category_id] ?? 'N/A';

            $item->sub_category_name = $subCategories[$item->sub_category_id] ?? 'N/A'; // Corrected key mapping
            $item->unit_name = $units[$item->unit_id] ?? 'N/A';
        }




        return response()->json($item);
    }


    // approved list
    public function approved_list()
    {

        $store_data = DB::connection('mysql_second')
            ->table('stores')
            ->pluck('store_name', 'id');

        $indent_books_details = DB::table('indent_books')->where('user_id', auth()->user()->id)->where('status', 1)->orderBy('id', 'DESC')->get();

        foreach ($indent_books_details as $item) {
            $item->store_name = $store_data[$item->store_id] ?? 'N/A';
        }


        // dd($storeMasters);
        return view('indent-book.approved', compact('indent_books_details'));
    }

    // rejected list
    public function rejected_list()
    {

        $store_data = DB::connection('mysql_second')
            ->table('stores')
            ->pluck('store_name', 'id');

        $indent_books_details = DB::table('indent_books')->where('user_id', auth()->user()->id)->where('status', 0)->orderBy('id', 'DESC')->get();

        foreach ($indent_books_details as $item) {
            $item->store_name = $store_data[$item->store_id] ?? 'N/A';
        }


        // dd($storeMasters);
        return view('indent-book.rejected', compact('indent_books_details'));
    }

    // for rejected re submit start

    public function rejected_re_submit($id)
    {
        $book_no = $this->generateBookNo();
        // Fetch the Indent Book record
        $indentBook = DB::table('indent_books')->where('id', $id)->first();

        $common_item_masters = DB::connection('mysql_second')->table('common_item_masters')->get()->keyBy('id');

        $categories = DB::connection('mysql_second')->table('categories')->pluck('category_name', 'id');
        $sub_category_masters = DB::connection('mysql_second')->table('sub_category_masters')->pluck('sub_category_name', 'id');
        $unit_masters = DB::connection('mysql_second')->table('unit_masters')->pluck('unit_name', 'id');

        $indent_books_details = DB::table('indent_books_details')->where('indent_book_id', $id)->get();

        foreach ($indent_books_details as $item) {
            $item_data = $common_item_masters[$item->asset_id] ?? null;

            if ($item_data) {
                $item->item_name = $item_data->item_name;
                $item->category_name = $categories[$item_data->category_id] ?? 'N/A';
                $item->sub_category_name = $sub_category_masters[$item_data->sub_category_id] ?? 'N/A';
                $item->unit_name = $unit_masters[$item_data->unit_id] ?? 'N/A';
            }
        }
        // Fetch the available store masters and assets to populate dropdowns
        $employee = Employee::where('id', auth()->user()->id)->first();

        $storeMasters = DB::connection('mysql_second')->table('stores')
            ->where('collage_name', $employee->college_id)
            ->where('department', $employee->department_id)
            ->first();


        $common_item_master = DB::connection('mysql_second')->table('common_item_masters')->get();

        // Return view with data
        return view('indent-book.rejected_re_submit', compact('indentBook', 'indent_books_details', 'storeMasters', 'common_item_master', 'book_no'));
    }

    public function rejected_re_submit_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'store_name' => 'required',
            'book_no' => 'required|unique:indent_books,book_no',
            'book_date' => 'required',
            'asset_name.*' => 'required',
            'qty_required.*' => 'required',
            'status' => 'required',

        ]);


        // Create Indent Book using DB Query
        $indentBookId = DB::table('indent_books')->insertGetId([
            'store_id' => $request->store_name,
            'book_no' => $request->book_no,
            'date' => $request->book_date,
            'user_id' => auth()->user()->id,
            'status' => $request->status,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        // dd( $directPurchaseId);

        // Create Asset Details using DB Query
        foreach ($request->asset_name as $index => $assetId) {
            $indent_book_assets =  DB::table('indent_books_details')->insert([
                'indent_book_id' => $indentBookId,
                'asset_id' => $assetId,
                'qty_required' => $request->qty_required[$index],
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
        // dd( $direct_purchase_assets);

        return redirect()->route('indent.book.index')->with('success', 'Indent Book added successfully.');
    }

    //for rejected re-submit end

    // department head start

    public function indent_book_department_head_pending_list()
    {

        $store_data = DB::connection('mysql_second')
            ->table('stores')
            ->pluck('store_name', 'id');

        $employee = Employee::where('id', auth()->user()->id)
            ->first();

        $employees = Employee::where('college_id', $employee->college_id)
            ->where('department_id', $employee->department_id)
            ->get();

        $employeeIds = $employees->pluck('id')->toArray();

        $indent_books_details = DB::table('indent_books')
            ->whereIn('user_id', $employeeIds)
            ->where('status', 2)
            ->orderBy('id', 'DESC')
            ->get();

        foreach ($indent_books_details as $item) {
            $item->store_name = $store_data[$item->store_id] ?? 'N/A';
        }


        // dd($storeMasters);
        return view('indent-book.department-head.pending', compact('indent_books_details'));
    }


    public function indent_book_department_head_approved_list()
    {

        $store_data = DB::connection('mysql_second')
            ->table('stores')
            ->pluck('store_name', 'id');

        $employee = Employee::where('id', auth()->user()->id)
            ->first();

        $employees = Employee::where('college_id', $employee->college_id)
            ->where('department_id', $employee->department_id)
            ->get();


        $employeeIds = $employees->pluck('id')->toArray();

        $indent_books_details = DB::table('indent_books')
            ->whereIn('user_id', $employeeIds)
            ->where('status', 1)
            ->orderBy('id', 'DESC')
            ->get();

        foreach ($indent_books_details as $item) {
            $item->store_name = $store_data[$item->store_id] ?? 'N/A';
        }


        // dd($storeMasters);
        return view('indent-book.department-head.approved', compact('indent_books_details'));
    }


    public function indent_book_department_head_rejected_list()
    {

        $store_data = DB::connection('mysql_second')
            ->table('stores')
            ->pluck('store_name', 'id');

        $employee = Employee::where('id', auth()->user()->id)
            ->first();

        $employees = Employee::where('college_id', $employee->college_id)
            ->where('department_id', $employee->department_id)
            ->get();

        $employeeIds = $employees->pluck('id')->toArray();

        $indent_books_details = DB::table('indent_books')
            ->whereIn('user_id', $employeeIds)
            ->where('status', 0)
            ->orderBy('id', 'DESC')
            ->get();

        foreach ($indent_books_details as $item) {
            $item->store_name = $store_data[$item->store_id] ?? 'N/A';
        }


        // dd($storeMasters);
        return view('indent-book.department-head.rejected', compact('indent_books_details'));
    }


    public function indent_book_department_head_edit($id)
    {
        // Fetch the Indent Book record
        $indentBook = DB::table('indent_books')->where('id', $id)->first();

        $common_item_masters = DB::connection('mysql_second')->table('common_item_masters')->get()->keyBy('id');

        $categories = DB::connection('mysql_second')->table('categories')->pluck('category_name', 'id');
        $sub_category_masters = DB::connection('mysql_second')->table('sub_category_masters')->pluck('sub_category_name', 'id');
        $unit_masters = DB::connection('mysql_second')->table('unit_masters')->pluck('unit_name', 'id');

        $indent_books_details = DB::table('indent_books_details')->where('indent_book_id', $id)->get();

        foreach ($indent_books_details as $item) {
            $item_data = $common_item_masters[$item->asset_id] ?? null;

            if ($item_data) {
                $item->item_name = $item_data->item_name;
                $item->category_name = $categories[$item_data->category_id] ?? 'N/A';
                $item->sub_category_name = $sub_category_masters[$item_data->sub_category_id] ?? 'N/A';
                $item->unit_name = $unit_masters[$item_data->unit_id] ?? 'N/A';
            }
        }
        // Fetch the available store masters and assets to populate dropdowns
        $employee = Employee::where('id', auth()->user()->id)->first();

        $storeMasters = DB::connection('mysql_second')->table('stores')
            ->where('id', $indentBook->store_id)
            ->first();


        $common_item_master = DB::connection('mysql_second')->table('common_item_masters')->get();

        // Return view with data
        return view('indent-book.department-head.edit', compact('indentBook', 'indent_books_details', 'storeMasters', 'common_item_master'));
    }



    public function indent_book_department_head_update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'status' => 'required',
        ]);

        if ($request->status == 0) {
            // Update the Indent Book record
            DB::table('indent_books')->where('id', $id)->update([
                'status' => $request->status,
                'reason' => $request->reason,
                'rejected_date' => now(),
                'approved_by' => auth()->user()->id,
                'updated_at' => now(),
            ]);
            
        } else {

            DB::table('indent_books')->where('id', $id)->update([
                'status' => $request->status,
                'reason' => $request->reason,
                'approved_date' => now(),
                'approved_by' => auth()->user()->id,
                'updated_at' => now(),
            ]);
        }

        // Redirect with success message
        return redirect()->route('indent.book.department.head.pending.list')->with('success', 'Indent Book updated successfully.');
    }

    // department head end

}
