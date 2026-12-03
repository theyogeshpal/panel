<?php

namespace App\Http\Controllers;

use App\Models\Deduction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class DeductionController extends Controller
{
    public function index()
    {
        if (request()->ajax()) {
            return datatables()->of(Deduction::get())
                ->setRowId(function ($deduction) {
                    return $deduction->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-c')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }

                    // if (auth()->user()->can('delete-deduction')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.deduction.index');
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|unique:deduction,name,except,id',
            'status' => 'required',

        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $deduction = Deduction::create($request->all());

        return response()->json(['success' => 'Deduction added successfully']);
    }

    public function edit($id)
    {
        $deduction = Deduction::find($id);
        return response()->json(['data' => $deduction]);
    }

    public function update(Request $request)
    {
        // dd($request->all());
        $validator = Validator::make($request->all(), [
            'name' => 'required|unique:deduction,name,except,id',
            'status' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        Deduction::whereId($request->hidden_id)->update([
            'name' => $request->name,
            'status' => $request->status
        ]);


        return response()->json(['success' => 'Deduction updated successfully']);
    }

    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if ($logged_user->can('delete-deduction')) {
            Deduction::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();

        // Check if user has permission to delete
        if ($logged_user->can('delete-deduction')) {

            // Get selected GPF Interest Rate IDs
            $deduction_id = $request['DeductionIdArray'];

            // Check if any records are selected
            if (!empty($deduction_id)) {

                // Delete selected records
                $deduction = Deduction::whereIn('id', $deduction_id);

                // Check if records are deleted successfully
                if ($deduction->delete()) {
                    return response()->json(['success' => 'Selected records deleted successfully']);
                }

                return response()->json(['error' => 'Error, selected records cannot be deleted']);
            }

            // No records selected
            return response()->json(['error' => 'No records selected']);
        }

        // User not authorized
        return response()->json(['error' => 'You are not authorized']);
    }
}
