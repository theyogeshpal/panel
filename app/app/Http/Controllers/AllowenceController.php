<?php

namespace App\Http\Controllers;

use App\Models\Allowence;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AllowenceController extends Controller
{
    public function index()
    {
        if (request()->ajax()) {
            return datatables()->of(Allowence::get())
                ->setRowId(function ($allowence) {
                    return $allowence->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-c')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    
                    // if (auth()->user()->can('delete-allowence')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }

                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.allowence.index');
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|unique:allowence,name,except,id',
            'status' => 'required',

        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $allowence = Allowence::create($request->all());

        return response()->json(['success' => 'Allowence added successfully']);
    }

    public function edit($id)
    {
        // dd($id);

        $allowence = Allowence::find($id);
        return response()->json([
            'data' => $allowence
        ]);
    }


    public function update(Request $request)
    {
        // dd($request->all());
        $validator = Validator::make($request->all(), [
            'name' => 'required|unique:allowence,name,except,id',
            'status' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        Allowence::whereId($request->hidden_id)->update([
            'name' => $request->name,
            'status' => $request->status
        ]);


        return response()->json(['success' => 'Allowence updated successfully']);
    }



    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if ($logged_user->can('delete-allowence')) {
            Allowence::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();

        // Check if user has permission to delete
        if ($logged_user->can('delete-allowence')) {

            // Get selected GPF Interest Rate IDs
            $allowence_id = $request['AllowenceIdArray'];

            // Check if any records are selected
            if (!empty($allowence_id)) {

                // Delete selected records
                $allowence = Allowence::whereIn('id', $allowence_id);

                // Check if records are deleted successfully
                if ($allowence->delete()) {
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
