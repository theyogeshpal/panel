<?php

namespace App\Http\Controllers;

use App\Models\FamilyRelation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class FamilyRelationController extends Controller
{
    public function index()
    {
        if (request()->ajax()) {
            return datatables()->of(FamilyRelation::get())
                ->setRowId(function ($family_relation) {
                    return $family_relation->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-family-relation')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    
                    // if (auth()->user()->can('delete-family-relation')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }

                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.family_relation.index');
    }



public function store(Request $request)
{
    $validator = Validator::make($request->all(), [
        'name' => 'required|unique:family_relation,name,except,id',
        'status' => 'required',

    ]);

    if ($validator->fails())
    {
        return response()->json(['errors' => $validator->errors()->all()]);
    }

    $family_relation = FamilyRelation::create($request->all());

    return response()->json(['success' => 'Family Relation added successfully']);
}

public function edit($id)
{
    $family_relation = FamilyRelation::find($id);
    return response()->json($family_relation);
}

public function update(Request $request)
{
    $validator = Validator::make($request->all(), [
        'name' => 'required',
        'status' => 'required',
    ]);

    if ($validator->fails())
    {
        return response()->json(['errors' => $validator->errors()->all()]);
    }

    FamilyRelation::whereId($request->hidden_id)->update([
    'name' => $request->name,
    'status' => $request->status
]);


    return response()->json(['success' => 'family Relation updated successfully']);
}


public function destroy($id)
{
    if (!env('USER_VERIFIED')) {
        return response()->json(['error' => 'This feature is disabled for demo!']);
    }

    $logged_user = auth()->user();

    if ($logged_user->can('delete-family-relation')) {
        FamilyRelation::whereId($id)->delete();
        return response()->json(['success' => __('Data is successfully deleted')]);

    }

    return response()->json(['success' => __('You are not authorized')]);



}
//         public function delete_by_selection(Request $request)
// {

//     $logged_user = auth()->user();

//     if ($logged_user->can('delete-family-relation')) {

//         $family_relation_id = $request['familyRelationIdArray'];
//         $family_relation = FamilyRelation::whereIntegerInRaw('id', $family_relation_id);

//         if ($family_relation->delete()) {
//             return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Family Relation')])]);
//         } else {
//             return response()->json(['error' => 'Error,selected users can not be deleted']);
//         }
//     }
//     return response()->json(['success' => __('You are not authorized')]);
// }

public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('delete-family-relation')) {
            $family_relation_id = $request['familyRelationIdArray'];
            if (!empty($family_relation_id)) {
                $family_relation = FamilyRelation::whereIn('id', $family_relation_id);
                if ($family_relation->delete()) {
                    return response()->json(['success' => 'Selected records deleted successfully']);
                }
                return response()->json(['error' => 'Error, selected records cannot be deleted']);
            }
            return response()->json(['error' => 'No records selected']);
        }
        return response()->json(['error' => 'You are not authorized']);
    }
}
