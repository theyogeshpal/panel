<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use App\Models\SpecialAllowence;

class SpecialAllowenceController extends Controller
{
    public function index()
    {
        if (request()->ajax()) {
            return datatables()->of(SpecialAllowence::get())
                ->setRowId(function ($SpecialAllowence) {
                    return $SpecialAllowence->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-special_allowence')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="special_allowence_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('delete-special_allowence')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="special_allowence_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.Special_allowence.index');
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|unique:special_allowence,name,except,id',
            'status' => 'required',

        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $SpecialAllowence = SpecialAllowence::create($request->all());

        return response()->json(['success' => 'Special Allowence added successfully']);
    }

    public function edit($id)
    {
        // dd($id);

        $special_allowence = SpecialAllowence::find($id);
        return response()->json([
            'data' => $special_allowence
        ]);
    }


    public function update(Request $request)
    {
        // dd($request->all());
        $validator = Validator::make($request->all(), [
            'name' => 'required|unique:special_allowence,name,except,id',
            'status' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        SpecialAllowence::whereId($request->hidden_id)->update([
            'name' => $request->name,
            'status' => $request->status
        ]);


        return response()->json(['success' => 'Special Allowence updated successfully']);
    }



    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if ($logged_user->can('delete-special_allowence')) {
            SpecialAllowence::whereId($id)->delete();
            return response()->json(['success' => __('Special Allowence is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }

    public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();

        // Check if user has permission to delete
        if ($logged_user->can('delete-special_allowence')) {

            // Get selected GPF Interest Rate IDs
            $special_allowence_id = $request['AllowenceIdArray'];

            // Check if any records are selected
            if (!empty($special_allowence_id)) {

                // Delete selected records
                $special_allowence = SpecialAllowence::whereIn('id', $special_allowence_id);

                // Check if records are deleted successfully
                if ($special_allowence->delete()) {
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
